const express = require("express");
const path = require("path");
const fs = require("fs");
const sass = require("sass");

global.folderScss = path.join(__dirname, "resurse", "scss");
global.folderCss = path.join(__dirname, "resurse", "css");

const app = express();
const PORT = 8080;

app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));

app.use("/resurse", express.static(path.join(__dirname, "resurse")));

const dateErori = JSON.parse(
    fs.readFileSync(path.join(__dirname, "erori.json"), "utf8")
);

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

app.get(["/", "/index", "/home"], (req, res) => {
    res.render("pagini/index", {
        titlu: "FitCore - Magazin online pentru fitness",
        ip: req.ip
    });
});



app.get("/despre", (req, res) => {
    res.render("pagini/despre", {
        titlu: "Despre FitCore"
    });
});

app.use((req, res) => {
    afisareEroare(res, 404);
});

app.listen(PORT, () => {
    console.log(`Serverul rulează la http://localhost:${PORT}`);
    console.log("Director index.js:", __dirname);
    console.log("Fișier index.js:", __filename);
    console.log("Director curent:", process.cwd());
});


function compileazaScss(caleScss, caleCss) {
    try {
        // Stabilim calea SCSS
        const inputScss = path.isAbsolute(caleScss)
            ? caleScss
            : path.join(global.folderScss, caleScss);

        // Stabilim calea CSS
        const numeCss = caleCss || (path.parse(inputScss).name + ".css");

        const outputCss = path.isAbsolute(numeCss)
            ? numeCss
            : path.join(global.folderCss, numeCss);

        // Creăm folderul CSS dacă nu există
        fs.mkdirSync(path.dirname(outputCss), {
            recursive: true
        });

        // BACKUP înainte de compilare
        if (fs.existsSync(outputCss)) {
            const caleRelativa = path.relative(
                global.folderCss,
                outputCss
            );

            const folderBackup = path.join(
                __dirname,
                "backup",
                "resurse",
                "css",
                path.dirname(caleRelativa)
            );

            fs.mkdirSync(folderBackup, {
                recursive: true
            });

            const nume = path.parse(outputCss).name;
            const extensie = path.parse(outputCss).ext;
            const timestamp = Date.now();

            const fisierBackup = path.join(
                folderBackup,
                `${nume}_${timestamp}${extensie}`
            );

            try {
                fs.copyFileSync(outputCss, fisierBackup);
                console.log("Backup realizat:", fisierBackup);
            } catch (err) {
                console.error("Eroare la copierea backup:", err);
            }
        }

        // Compilare SCSS -> CSS
        const rezultat = sass.compile(inputScss);

        fs.writeFileSync(outputCss, rezultat.css);

        console.log("SCSS compilat:", inputScss);

    } catch (err) {
        console.error("Eroare la compilarea SCSS:", err.message);
    }
}
