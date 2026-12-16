const { Pool } = require("pg");

/**
 * Clasa Singleton pentru gestionarea conexiunii si a interogarilor catre baza de date PostgreSQL.
 */
class AccesBD {
    /** @type {AccesBD|null} */
    static instanta = null;

    /**
     * Constructorul clasei AccesBD. Arunca eroare daca exista deja o instanta.
     */
    constructor() {
        if (AccesBD.instanta) {
            throw new Error("Clasa AccesBD este Singleton si a fost deja instantiata! Folositi getInstanta().");
        }
        this.#client = null;
    }

    #client;

    /**
     * Returneaza clientul/pool-ul de conexiune la baza de date.
     * @returns {Pool}
     */
    get client() {
        return this.#client;
    }

    /**
     * Initializeaza conexiunea la baza de date cu datele de autentificare.
     * @param {Object} [config] - Obiectul de configurare a conexiunii
     * @param {string} [config.user="fitcore_user"] - Utilizatorul BD
     * @param {string} [config.password="fitcore_pass"] - Parola BD
     * @param {string} [config.database="fitcore"] - Numele bazei de date
     * @param {number} [config.port=5432] - Portul serverului PostgreSQL
     * @param {string} [config.host="localhost"] - Adresa serverului
     */
    init({
        user = "fitcore_user",
        password = "fitcore_pass",
        database = "fitcore",
        port = 5432,
        host = "localhost"
    } = {}) {
        this.#client = new Pool({ user, password, database, port, host });
    }

    /**
     * Returneaza unica instanta a clasei AccesBD, initializand-o la primul apel.
     * @param {Object} [config] - Date optionale de conectare la BD
     * @returns {AccesBD}
     */
    static getInstanta(config) {
        if (!AccesBD.instanta) {
            AccesBD.instanta = new AccesBD();
            AccesBD.instanta.init(config);
        }
        return AccesBD.instanta;
    }

    /**
     * Executa o interogare SELECT cu callback.
     * @param {Object} obiect - Parametrii interogarii
     * @param {string} obiect.tabel - Numele tabelului
     * @param {string[]} obiect.campuri - Campurile selectate
     * @param {string[]} [obiect.conditiiAnd=[]] - Vector de conditii unite prin AND
     * @param {function(Error|null, Object|null): void} callback - Functie callback(err, rez)
     */
    select(obiect, callback) {
        const campuriStr = obiect.campuri && obiect.campuri.length ? obiect.campuri.join(", ") : "*";
        let conditieWhere = "";
        if (obiect.conditiiAnd && obiect.conditiiAnd.length > 0) {
            conditieWhere = " WHERE " + obiect.conditiiAnd.join(" AND ");
        }
        const query = `SELECT ${campuriStr} FROM ${obiect.tabel}${conditieWhere}`;
        this.#client.query(query, (err, rez) => {
            callback(err, rez);
        });
    }

    /**
     * Executa asincron o interogare SELECT.
     * @param {Object} obiect - Parametrii interogarii
     * @param {string} obiect.tabel - Numele tabelului
     * @param {string[]} obiect.campuri - Campurile selectate
     * @param {string[]} [obiect.conditiiAnd=[]] - Vector de conditii unite prin AND
     * @returns {Promise<Object>} Rezultatul interogarii
     */
    async selectAsync(obiect) {
        const campuriStr = obiect.campuri && obiect.campuri.length ? obiect.campuri.join(", ") : "*";
        let conditieWhere = "";
        if (obiect.conditiiAnd && obiect.conditiiAnd.length > 0) {
            conditieWhere = " WHERE " + obiect.conditiiAnd.join(" AND ");
        }
        const query = `SELECT ${campuriStr} FROM ${obiect.tabel}${conditieWhere}`;
        return await this.#client.query(query);
    }

    /**
     * Actualizeaza inregistrari dintr-un tabel pe baza campurilor, valorilor si conditiilor date.
     * @param {Object} obiect - Parametrii actualizarii
     * @param {string} obiect.tabel - Numele tabelului
     * @param {string[]} obiect.campuri - Campurile de modificat
     * @param {Array<*>} obiect.valori - Valorile noi corespunzatoare campurilor
     * @param {string[]} [obiect.conditiiAnd=[]] - Conditiile de selectare a randurilor
     * @param {function(Error|null, Object|null): void} callback - Functie callback(err, rez)
     */
    update(obiect, callback) {
        const seturi = obiect.campuri.map((camp, idx) => `${camp} = $${idx + 1}`).join(", ");
        let conditieWhere = "";
        if (obiect.conditiiAnd && obiect.conditiiAnd.length > 0) {
            conditieWhere = " WHERE " + obiect.conditiiAnd.join(" AND ");
        }
        const query = `UPDATE ${obiect.tabel} SET ${seturi}${conditieWhere}`;
        this.#client.query(query, obiect.valori, (err, rez) => {
            callback(err, rez);
        });
    }

    /**
     * Insereaza o inregistrare noua intr-un tabel.
     * @param {Object} obiect - Parametrii inserarii
     * @param {string} obiect.tabel - Numele tabelului
     * @param {string[]} obiect.campuri - Vectorul numelor de coloane
     * @param {Array<*>} obiect.valori - Vectorul valorilor de inserat
     * @param {function(Error|null, Object|null): void} callback - Functie callback(err, rez)
     */
    insert(obiect, callback) {
        const campuriStr = obiect.campuri.join(", ");
        const parametri = obiect.valori.map((_, idx) => `$${idx + 1}`).join(", ");
        const query = `INSERT INTO ${obiect.tabel} (${campuriStr}) VALUES (${parametri}) RETURNING *`;
        this.#client.query(query, obiect.valori, (err, rez) => {
            callback(err, rez);
        });
    }

    /**
     * Sterge inregistrari dintr-un tabel pe baza conditiilor date.
     * @param {Object} obiect - Parametrii stergerii
     * @param {string} obiect.tabel - Numele tabelului
     * @param {string[]} [obiect.conditiiAnd=[]] - Conditiile de stergere
     * @param {function(Error|null, Object|null): void} callback - Functie callback(err, rez)
     */
    delete(obiect, callback) {
        let conditieWhere = "";
        if (obiect.conditiiAnd && obiect.conditiiAnd.length > 0) {
            conditieWhere = " WHERE " + obiect.conditiiAnd.join(" AND ");
        }
        const query = `DELETE FROM ${obiect.tabel}${conditieWhere}`;
        this.#client.query(query, (err, rez) => {
            callback(err, rez);
        });
    }
}

module.exports = AccesBD;