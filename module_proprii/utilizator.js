const crypto = require("crypto");
const nodemailer = require("nodemailer");
const AccesBD = require("./accesbd.js");
const { RolFactory } = require("./roluri.js");

/**
 * Clasa care modeleaza un utilizator al aplicatiei FitCore si operatiile cu baza de date.
 */
class Utilizator {
    static tipConexiune = "local";
    static tabel = "utilizatori";
    static parolaCriptare = "fitcore_secret_key_2026";

    /**
     * Creeaza o instanta de tip Utilizator.
     * @param {Object} [param] - Datele initiale ale utilizatorului
     * @param {number} [param.id] - Identificatorul numeric din tabel
     * @param {string} [param.username=""] - Numele de utilizator
     * @param {string} [param.nume=""] - Numele de familie
     * @param {string} [param.prenume=""] - Prenumele
     * @param {string} [param.parola=""] - Parola (criptata sau in clar)
     * @param {string} [param.email=""] - Adresa de e-mail
     * @param {string} [param.culoare_chat="black"] - Culoarea preferata in chat
     * @param {Date} [param.data_adaugare] - Data crearii contului
     * @param {string} [param.cod=""] - Codul de confirmare mail
     * @param {boolean} [param.confirmat_mail=false] - Status confirmare mail
     * @param {string} [param.rol="comun"] - Codul rolului ("admin", "moderator", "comun")
     * @param {string} [param.poza=""] - Calea catre poza de profil
     */
    constructor({
        id,
        username = "",
        nume = "",
        prenume = "",
        parola = "",
        email = "",
        culoare_chat = "black",
        data_adaugare = new Date(),
        cod = "",
        confirmat_mail = false,
        rol = "comun",
        poza = ""
    } = {}) {
        this.id = id;
        this.username = username;
        this.nume = nume;
        this.prenume = prenume;
        this.parola = parola;
        this.email = email;
        this.culoare_chat = culoare_chat;
        this.data_adaugare = data_adaugare;
        this.cod = cod;
        this.confirmat_mail = confirmat_mail;
        this.rol = RolFactory.creeazaRol(rol);
        this.poza = poza;
    }

    /**
     * Cripteaza o parola folosind algoritmul scrypt.
     * @param {string} parola - Parola in clar
     * @returns {string} Parola criptata hexazecimal
     */
    static criptareParola(parola) {
        return crypto.scryptSync(parola, Utilizator.parolaCriptare, 64).toString("hex");
    }

    /**
     * Verifica daca numele sau prenumele respecta formatul valid (doar litere, spatii sau cratima).
     * @param {string} [numeVerificat=this.nume] - Stringul de verificat
     * @returns {boolean}
     */
    verificaNume(numeVerificat = this.nume) {
        return typeof numeVerificat === "string" && /^[A-ZĂÂÎȘȚ][a-zăâîșțA-ZĂÂÎȘȚ\s-]{1,49}$/.test(numeVerificat.trim());
    }

    /**
     * Verifica daca username-ul are un format valid (litere, cifre, underscore, intre 3 si 30 caractere).
     * @param {string} [usernameVerificat=this.username] - Username-ul de verificat
     * @returns {boolean}
     */
    verificaUsername(usernameVerificat = this.username) {
        return typeof usernameVerificat === "string" && /^[a-zA-Z0-9_]{3,30}$/.test(usernameVerificat.trim());
    }

    /**
     * Verifica daca utilizatorul are un anumit drept pe baza rolului sau.
     * @param {symbol} drept - Dreptul verificat din obiectul Drepturi
     * @returns {boolean}
     */
    areDreptul(drept) {
        return this.rol ? this.rol.areDreptul(drept) : false;
    }

    /**
     * Salveaza utilizatorul curent in baza de date. Arunca eroare daca username-ul exista deja.
     * @returns {Promise<Object>} Inregistrarea inserata
     */
    async salvareUtilizator() {
        const existent = await Utilizator.getUtilizDupaUsernameAsync(this.username);
        if (existent) {
            throw new Error(`Username-ul "${this.username}" este deja folosit de un alt cont!`);
        }

        const parolaCriptata = Utilizator.criptareParola(this.parola);
        const bd = AccesBD.getInstanta();

        return new Promise((resolve, reject) => {
            bd.insert(
                {
                    tabel: Utilizator.tabel,
                    campuri: ["username", "nume", "prenume", "parola", "email", "culoare_chat", "cod", "confirmat_mail", "rol", "poza"],
                    valori: [
                        this.username,
                        this.nume,
                        this.prenume,
                        parolaCriptata,
                        this.email,
                        this.culoare_chat,
                        this.cod,
                        this.confirmat_mail,
                        this.rol.cod,
                        this.poza
                    ]
                },
                (err, rez) => {
                    if (err) return reject(err);
                    this.id = rez.rows[0].id;
                    resolve(rez.rows[0]);
                }
            );
        });
    }

    /**
     * Modifica datele utilizatorului curent in baza de date. Arunca eroare daca nu exista.
     * @param {Object} dateNoi - Obiect cu proprietatile de actualizat
     * @returns {Promise<Object>}
     */
    async modifica(dateNoi) {
        if (!this.id && !this.username) {
            throw new Error("Utilizatorul nu exista (lipsesc id-ul si username-ul).");
        }

        const campuri = Object.keys(dateNoi);
        const valori = Object.values(dateNoi).map((val, idx) =>
            campuri[idx] === "parola" ? Utilizator.criptareParola(val) : val
        );
        const conditie = this.id ? `id = ${parseInt(this.id, 10)}` : `username = '${this.username}'`;

        const bd = AccesBD.getInstanta();
        return new Promise((resolve, reject) => {
            bd.update(
                {
                    tabel: Utilizator.tabel,
                    campuri,
                    valori,
                    conditiiAnd: [conditie]
                },
                (err, rez) => {
                    if (err) return reject(err);
                    if (rez.rowCount === 0) {
                        return reject(new Error("Utilizatorul de modificat nu a fost gasit in baza de date."));
                    }
                    Object.assign(this, dateNoi);
                    resolve(rez);
                }
            );
        });
    }

    /**
     * Sterge utilizatorul curent din baza de date. Arunca eroare daca nu exista.
     * @returns {Promise<Object>}
     */
    async sterge() {
        if (!this.id && !this.username) {
            throw new Error("Utilizatorul nu exista si nu poate fi sters.");
        }

        const conditie = this.id ? `id = ${parseInt(this.id, 10)}` : `username = '${this.username}'`;
        const bd = AccesBD.getInstanta();

        return new Promise((resolve, reject) => {
            bd.delete(
                {
                    tabel: Utilizator.tabel,
                    conditiiAnd: [conditie]
                },
                (err, rez) => {
                    if (err) return reject(err);
                    if (rez.rowCount === 0) {
                        return reject(new Error("Utilizatorul nu a fost gasit in tabel pentru stergere."));
                    }
                    resolve(rez);
                }
            );
        });
    }

    /**
     * Cauta un utilizator dupa username (metoda statica cu callback).
     * @param {string} username - Username-ul cautat
     * @param {Object} obParam - Obiect auxiliar transmis catre callback (ex. { parola })
     * @param {function(Error|null, Utilizator|null, Object): void} callback - Functia de procesare
     */
    static getUtilizDupaUsername(username, obParam, callback) {
        const bd = AccesBD.getInstanta();
        bd.select(
            {
                tabel: Utilizator.tabel,
                campuri: ["*"],
                conditiiAnd: [`username = '${username.replace(/'/g, "''")}'`]
            },
            (err, rez) => {
                if (err) {
                    return callback(err, null, obParam);
                }
                if (!rez || rez.rows.length === 0) {
                    return callback(null, null, obParam);
                }
                const utiliz = new Utilizator(rez.rows[0]);
                callback(null, utiliz, obParam);
            }
        );
    }

    /**
     * Cauta asincron un utilizator dupa username.
     * @param {string} username - Username-ul cautat
     * @returns {Promise<Utilizator|null>} Instanta Utilizator sau null
     */
    static async getUtilizDupaUsernameAsync(username) {
        const bd = AccesBD.getInstanta();
        const rez = await bd.selectAsync({
            tabel: Utilizator.tabel,
            campuri: ["*"],
            conditiiAnd: [`username = '${username.replace(/'/g, "''")}'`]
        });
        if (!rez || rez.rows.length === 0) {
            return null;
        }
        return new Utilizator(rez.rows[0]);
    }

    /**
     * Cauta utilizatori dupa un set de proprietati definite in obParam (metoda statica cu callback).
     * @param {Object} obParam - Proprietatile dupa care se face filtrarea
     * @param {function(Error|null, Utilizator[]): void} callback - Functia callback(err, listaUtiliz)
     */
    static cauta(obParam, callback) {
        const conditii = [];
        for (const [cheie, val] of Object.entries(obParam || {})) {
            if (val !== undefined && val !== null) {
                if (typeof val === "string") {
                    conditii.push(`${cheie} = '${val.replace(/'/g, "''")}'`);
                } else {
                    conditii.push(`${cheie} = ${val}`);
                }
            }
        }

        const bd = AccesBD.getInstanta();
        bd.select(
            {
                tabel: Utilizator.tabel,
                campuri: ["*"],
                conditiiAnd: conditii
            },
            (err, rez) => {
                if (err) {
                    return callback(err, []);
                }
                const listaUtiliz = (rez ? rez.rows : []).map(rand => new Utilizator(rand));
                callback(null, listaUtiliz);
            }
        );
    }

    /**
     * Cauta asincron utilizatori dupa proprietatile setate in obParam.
     * @param {Object} obParam - Proprietatile dupa care se face filtrarea
     * @returns {Promise<Utilizator[]>} Lista de instante Utilizator
     */
    static async cautaAsync(obParam) {
        const conditii = [];
        for (const [cheie, val] of Object.entries(obParam || {})) {
            if (val !== undefined && val !== null) {
                if (typeof val === "string") {
                    conditii.push(`${cheie} = '${val.replace(/'/g, "''")}'`);
                } else {
                    conditii.push(`${cheie} = ${val}`);
                }
            }
        }

        const bd = AccesBD.getInstanta();
        const rez = await bd.selectAsync({
            tabel: Utilizator.tabel,
            campuri: ["*"],
            conditiiAnd: conditii
        });
        return (rez ? rez.rows : []).map(rand => new Utilizator(rand));
    }

    /**
     * Trimite un e-mail catre utilizatorul curent folosind Nodemailer.
     * @param {string} subiect - Subiectul mesajului
     * @param {string} mesajText - Continutul plain-text
     * @param {string} mesajHtml - Continutul HTML
     * @param {Array<Object>} [atasamente=[]] - Lista de atasamente Nodemailer
     * @returns {Promise<Object>} Informatiile trimiterii
     */
    async trimiteMail(subiect, mesajText, mesajHtml, atasamente = []) {
        const transp = nodemailer.createTransport({
            service: "gmail",
            secure: false,
            auth: {
                user: "fitcore.proiect@gmail.com",
                pass: "parola_aplicatie_smtp"
            },
            tls: {
                rejectUnauthorized: false
            }
        });

        return await transp.sendMail({
            from: '"FitCore" <fitcore.proiect@gmail.com>',
            to: this.email,
            subject: subiect,
            text: mesajText,
            html: mesajHtml,
            attachments: atasamente
        });
    }
}

module.exports = Utilizator;