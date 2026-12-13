const express = require("express");
const path = require("path");
const fs = require("fs");
const sass = require("sass");

let sharp = null;
try {
    sharp = require("sharp");
} catch (err) {
    console.log("Atentie: pachetul 'sharp' nu este instalat. Ruleaza: npm install sharp");
}

const app = express();
const PORT = 8080;

const obGlobal = {
    folderScss: path.join(__dirname, "resurse", "scss"),
    folderCss: path.join(__dirname, "resurse", "css")
};

app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));

app.use("/resurse", express.static(path.join(__dirname, "resurse")));

let dateErori = {
    eroare_default: { titlu: "Eroare", text: "A aparut o eroare.", imagine: "" },
    info_erori: []
};
const caleErori = path.join(__dirname, "erori.json");
if (fs.existsSync(caleErori)) {
    dateErori = JSON.parse(fs.readFileSync(caleErori, "utf8"));
}

let dateGalerie = {
    cale_galerie: "resurse/imagini/galerie",
    imagini: []
};
const caleGalerieJson = path.join(__dirname, "galerie.json");
if (fs.existsSync(caleGalerieJson)) {
    dateGalerie = JSON.parse(fs.readFileSync(caleGalerieJson, "utf8"));
} else {
    console.log("Atentie: fisierul galerie.json nu a fost gasit!");
}

const foldere = [
    "temp",
    "logs",
    "backup",
    "fisiere_uploadate"
];

for (const numeFolder of foldere) {
    const caleFolder = path.join(__dirname, numeFolder);
    if (!fs.existsSync(caleFolder)) {
        fs.mkdirSync(caleFolder, { recursive: true });
    }
}

if (!fs.existsSync(obGlobal.folderScss)) {
    fs.mkdirSync(obGlobal.folderScss, { recursive: true });
}
if (!fs.existsSync(obGlobal.folderCss)) {
    fs.mkdirSync(obGlobal.folderCss, { recursive: true });
}

function compileazaScss(caleScss, caleCss) {
    const caleAbsScss = path.isAbsolute(caleScss)
        ? caleScss
        : path.join(obGlobal.folderScss, caleScss);

    if (!fs.existsSync(caleAbsScss)) {
        return;
    }

    const numeFisier = path.parse(caleAbsScss).name;

    let caleAbsCss;
    if (!caleCss) {
        caleAbsCss = path.join(obGlobal.folderCss, `${numeFisier}.css`);
    } else {
        caleAbsCss = path.isAbsolute(caleCss)
            ? caleCss
            : path.join(obGlobal.folderCss, caleCss);
    }

    // salvare versiune veche in backup
    if (fs.existsSync(caleAbsCss)) {
        const folderBackupCss = path.join(__dirname, "backup", "resurse", "css");
        if (!fs.existsSync(folderBackupCss)) {
            fs.mkdirSync(folderBackupCss, { recursive: true });
        }

        const infoCss = path.parse(caleAbsCss);
        const caleBackup = path.join(folderBackupCss, `${infoCss.name}_${Date.now()}${infoCss.ext}`);

        try {
            fs.copyFileSync(caleAbsCss, caleBackup);
        } catch (err) {
            console.log("Eroare la backup:", err.message);
        }
    }

    try {
        const rezultat = sass.compile(caleAbsScss, { sourceMap: true });
        fs.writeFileSync(caleAbsCss, rezultat.css);
    } catch (err) {
        console.log("Eroare compilare scss:", err.message);
    }
}

// compilare initiala scss
const fisiereScss = fs.readdirSync(obGlobal.folderScss);
for (const fisier of fisiereScss) {
    if (path.extname(fisier) === ".scss") {
        compileazaScss(fisier);
    }
}

// urmarire modificari scss
fs.watch(obGlobal.folderScss, (eveniment, numeFisier) => {
    if (numeFisier && path.extname(numeFisier) === ".scss" && numeFisier !== "galerie-animata.scss") {
        const caleCompleta = path.join(obGlobal.folderScss, numeFisier);
        if (fs.existsSync(caleCompleta)) {
            setTimeout(() => {
                compileazaScss(numeFisier);
            }, 100);
        }
    }
});

// verificare date galerie la pornirea serverului
function verificaGalerie() {
    const caleFolder = path.join(__dirname, dateGalerie.cale_galerie);
    if (!fs.existsSync(caleFolder)) {
        console.log(`Eroare galerie: folderul "${dateGalerie.cale_galerie}" nu exista!`);
        return;
    }

    for (const img of dateGalerie.imagini) {
        const caleImg = path.join(caleFolder, img.cale_imagine);
        if (!fs.existsSync(caleImg)) {
            console.log(`Eroare galerie: fisierul "${img.cale_imagine}" lipseste din "${dateGalerie.cale_galerie}"!`);
        }
    }
}
verificaGalerie();

function verificaIntervalOrar(interval, oraCurentaMinute) {
    const [startStr, endStr] = interval.split("-");
    const [h1, m1] = startStr.split(":").map(Number);
    const [h2, m2] = endStr.split(":").map(Number);

    const startMinute = h1 * 60 + m1;
    const endMinute = h2 * 60 + m2;

    return oraCurentaMinute >= startMinute && oraCurentaMinute <= endMinute;
}

async function obtineImaginiGalerie(dataTest) {
    if (!dateGalerie.imagini || dateGalerie.imagini.length === 0) {
        return [];
    }

    const acum = dataTest ? new Date(dataTest) : new Date();
    const oraCurentaMinute = acum.getHours() * 60 + acum.getMinutes();

    const caleAbsGalerie = path.join(__dirname, dateGalerie.cale_galerie);
    const folderMediu = path.join(caleAbsGalerie, "mediu");
    const folderMic = path.join(caleAbsGalerie, "mic");

    if (!fs.existsSync(folderMediu)) {
        fs.mkdirSync(folderMediu, { recursive: true });
    }
    if (!fs.existsSync(folderMic)) {
        fs.mkdirSync(folderMic, { recursive: true });
    }

    const imaginiFiltrate = dateGalerie.imagini
        .filter(img => verificaIntervalOrar(img.timp, oraCurentaMinute))
        .slice(0, 10);

    const rezultat = [];

    for (const img of imaginiFiltrate) {
        const numeFaraExt = path.parse(img.cale_imagine).name;
        const caleOriginala = path.join(caleAbsGalerie, img.cale_imagine);
        const caleMediu = path.join(folderMediu, `${numeFaraExt}.webp`);
        const caleMic = path.join(folderMic, `${numeFaraExt}.webp`);

        let caleMediuWeb = `/${dateGalerie.cale_galerie}/${img.cale_imagine}`;
        let caleMicWeb = `/${dateGalerie.cale_galerie}/${img.cale_imagine}`;

        if (sharp && fs.existsSync(caleOriginala)) {
            try {
                if (!fs.existsSync(caleMediu)) {
                    await sharp(caleOriginala).resize(350).toFile(caleMediu);
                }
                if (!fs.existsSync(caleMic)) {
                    await sharp(caleOriginala).resize(250).toFile(caleMic);
                }
                caleMediuWeb = `/${dateGalerie.cale_galerie}/mediu/${numeFaraExt}.webp`;
                caleMicWeb = `/${dateGalerie.cale_galerie}/mic/${numeFaraExt}.webp`;
            } catch (err) {
                console.log("Eroare redimensionare imagine:", err.message);
            }
        }

        rezultat.push({
            ...img,
            cale_mare: `/${dateGalerie.cale_galerie}/${img.cale_imagine}`,
            cale_mediu: caleMediuWeb,
            cale_mic: caleMicWeb
        });
    }

    return rezultat;
}

function pregatesteGalerieAnimata() {
    if (!dateGalerie.imagini || dateGalerie.imagini.length < 5) {
        return [];
    }

    const optiuniImpare = [5, 7, 9, 11].filter(n => n <= dateGalerie.imagini.length);
    const nrImagini = optiuniImpare[Math.floor(Math.random() * optiuniImpare.length)];

    const imaginiAnimate = dateGalerie.imagini.slice(-nrImagini);

    const caleScssAnimata = path.join(obGlobal.folderScss, "galerie-animata.scss");
    if (fs.existsSync(caleScssAnimata)) {
        let continutScss = fs.readFileSync(caleScssAnimata, "utf8");
        continutScss = continutScss.replace(/\$nr-imagini:\s*\d+\s*!default;/, `$nr-imagini: ${nrImagini} !default;`);
        fs.writeFileSync(caleScssAnimata, continutScss);
        compileazaScss("galerie-animata.scss");
    }

    return imaginiAnimate;
}

function afisareEroare(res, identificator) {
    const eroare = dateErori.info_erori.find(
        element => element.identificator === identificator
    );

    if (!eroare) {
        return res.status(500).render("pagini/eroare", {
            titlu: dateErori.eroare_default.titlu,
            text: dateErori.eroare_default.text,
            imagine: dateErori.eroare_default.imagine
        });
    }

    res.status(identificator).render("pagini/eroare", {
        titlu: eroare.titlu,
        text: eroare.text,
        imagine: eroare.imagine
    });
}

app.get("/favicon.ico", (req, res) => {
    res.sendFile(
        path.join(__dirname, "resurse", "ico", "favicon.ico")
    );
});

app.get(/^\/.*\.ejs$/, (req, res) => {
    afisareEroare(res, 400);
});

app.get(/^\/resurse\/?$/, (req, res) => {
    afisareEroare(res, 403);
});

app.get(["/", "/index", "/home"], async (req, res) => {
    const imagini = await obtineImaginiGalerie(req.query.data);
    const imaginiAnimate = pregatesteGalerieAnimata();
    res.render("pagini/index", {
        titlu: "FitCore - Magazin online pentru fitness",
        ip: req.ip,
        imagini,
        imaginiAnimate,
        caleGalerie: dateGalerie.cale_galerie
    });
});

app.get("/despre", (req, res) => {
    res.render("pagini/despre", {
        titlu: "Despre FitCore"
    });
});

app.get("/galerie", async (req, res) => {
    const imagini = await obtineImaginiGalerie(req.query.data);
    const imaginiAnimate = pregatesteGalerieAnimata();
    res.render("pagini/galerie", {
        titlu: "Galerie foto - FitCore",
        imagini,
        imaginiAnimate,
        caleGalerie: dateGalerie.cale_galerie
    });
});

app.use((req, res) => {
    afisareEroare(res, 404);
});

app.listen(PORT, () => {
    console.log(`Serverul ruleaza la http://localhost:${PORT}`);
    console.log("Director index.js:", __dirname);
    console.log("Fisier index.js:", __filename);
    console.log("Director curent:", process.cwd());
});
