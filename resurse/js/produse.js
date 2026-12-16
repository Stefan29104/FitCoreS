window.addEventListener("DOMContentLoaded", () => {
    const inpNume = document.getElementById("inp-nume");
    const inpDescriere = document.getElementById("inp-descriere");
    const inpPret = document.getElementById("inp-pret");
    const valPret = document.getElementById("val-pret");
    const inpSubcategorie = document.getElementById("inp-subcategorie");
    const inpNoutati = document.getElementById("inp-noutati");
    const inpLivrare = document.getElementById("inp-livrare");
    const inpGrupe = document.getElementById("inp-grupe");

    const gridProduse = document.getElementById("grid-produse");
    const articoleInitiale = Array.from(document.querySelectorAll(".produs"));
    const nrProduseSpan = document.getElementById("nr-produse");
    const mesajFaraProduse = document.getElementById("mesaj-fara-produse");

    // Actualizare valoare afisata langa input range
    inpPret.addEventListener("input", () => {
        valPret.textContent = inpPret.value;
    });

    // Validare live pe textarea (clasa Bootstrap is-invalid)
    function valideazaInputuri() {
        const valNume = inpNume.value.trim();
        // Invalid daca contine cifre sau caractere speciale nepermise
        if (valNume !== "" && /[0-9@#$%^&*]/.test(valNume)) {
            inpNume.classList.add("is-invalid");
            return false;
        }
        inpNume.classList.remove("is-invalid");
        return true;
    }

    inpNume.addEventListener("input", valideazaInputuri);

    function filtreazaProduse() {
        if (!valideazaInputuri()) {
            alert("Date invalide în câmpul Nume produs! Introduceți doar litere (fără cifre).");
            return;
        }

        const valNume = inpNume.value.trim().toLowerCase();
        const valDescriere = inpDescriere.value.trim().toLowerCase();
        const pretMaxim = parseFloat(inpPret.value);
        const valSubcat = inpSubcategorie.value.trim().toLowerCase();
        const radioMaterial = document.querySelector('input[name="gr-material"]:checked');
        const valMaterial = radioMaterial ? radioMaterial.value.toLowerCase() : "oricare";
        const doarNoutati = inpNoutati.checked;
        const valLivrare = inpLivrare.value;
        const grupeSelectate = Array.from(inpGrupe.selectedOptions).map(opt => opt.value.toLowerCase());

        // Pragul pentru noutati (produse adaugate dupa 1 decembrie 2026)
        const dataPragNoutati = new Date("2026-12-01");

        let vizibile = 0;

        for (const art of articoleInitiale) {
            const nume = art.dataset.nume;
            const descriere = art.dataset.descriere;
            const pret = parseFloat(art.dataset.pret);
            const subcat = art.dataset.subcategorie;
            const material = art.dataset.material;
            const dataProd = new Date(art.dataset.data);
            const livrare = art.dataset.livrare;
            const grupeProd = art.dataset.grupe.split(",");

            const condNume = valNume === "" || nume.startsWith(valNume);
            const condDescriere = valDescriere === "" || descriere.includes(valDescriere);
            const condPret = pret <= pretMaxim;
            const condSubcat = valSubcat === "" || subcat.includes(valSubcat);
            const condMaterial = valMaterial === "oricare" || material === valMaterial;
            const condNoutati = !doarNoutati || dataProd >= dataPragNoutati;
            const condLivrare = valLivrare === "oricare" || livrare === valLivrare;
            const condGrupe = grupeSelectate.length === 0 || grupeSelectate.some(g => grupeProd.includes(g));

            if (condNume && condDescriere && condPret && condSubcat && condMaterial && condNoutati && condLivrare && condGrupe) {
                art.style.display = "flex";
                vizibile++;
            } else {
                art.style.display = "none";
            }
        }

        nrProduseSpan.textContent = vizibile;
        if (vizibile === 0) {
            mesajFaraProduse.classList.remove("d-none");
        } else {
            mesajFaraProduse.classList.add("d-none");
        }
    }

    // Sortare dupa 2 chei: 1) nume, 2) raportul greutate_kg / pret
    function sorteazaProduse(semn) {
        if (!valideazaInputuri()) {
            alert("Corectați câmpul Nume produs înainte de sortare!");
            return;
        }

        const articoleCurente = Array.from(gridProduse.querySelectorAll(".produs"));
        articoleCurente.sort((a, b) => {
            const numeA = a.dataset.nume;
            const numeB = b.dataset.nume;

            const cmpNume = numeA.localeCompare(numeB, "ro");
            if (cmpNume !== 0) {
                return semn * cmpNume;
            }

            const raportA = parseFloat(a.dataset.greutate) / parseFloat(a.dataset.pret);
            const raportB = parseFloat(b.dataset.greutate) / parseFloat(b.dataset.pret);
            return semn * (raportA - raportB);
        });

        for (const art of articoleCurente) {
            gridProduse.appendChild(art);
        }
    }

    document.getElementById("btn-filtrare").addEventListener("click", filtreazaProduse);
    document.getElementById("btn-sort-cresc").addEventListener("click", () => sorteazaProduse(1));
    document.getElementById("btn-sort-desc").addEventListener("click", () => sorteazaProduse(-1));

    // Calculare suma / medie / min / max in div creat dinamic (dispare dupa 2 secunde)
    document.getElementById("btn-calcul").addEventListener("click", () => {
        if (!valideazaInputuri()) {
            alert("Corectați câmpul Nume produs înainte de calcul!");
            return;
        }

        const vizibile = Array.from(document.querySelectorAll(".produs")).filter(
            art => art.style.display !== "none"
        );

        if (vizibile.length === 0) {
            alert("Nu există produse afișate pentru calcul!");
            return;
        }

        const preturi = vizibile.map(art => parseFloat(art.dataset.pret));
        const suma = preturi.reduce((acc, val) => acc + val, 0);
        const media = suma / preturi.length;
        const minim = Math.min(...preturi);
        const maxim = Math.max(...preturi);

        const divCalcul = document.createElement("div");
        divCalcul.className = "box-calcul-fix";
        divCalcul.innerHTML = `
            <strong>Statistici prețuri (${vizibile.length} produse):</strong><br>
            Sumă: ${suma.toFixed(2)} lei | Medie: ${media.toFixed(2)} lei<br>
            Minim: ${minim.toFixed(2)} lei | Maxim: ${maxim.toFixed(2)} lei
        `;
        document.body.appendChild(divCalcul);

        setTimeout(() => {
            divCalcul.remove();
        }, 2000);
    });

    // Resetare cu confirm()
    document.getElementById("btn-resetare").addEventListener("click", () => {
        const raspuns = confirm("Sigur doriți să resetați toate filtrele și sortarea?");
        if (!raspuns) return;

        inpNume.value = "";
        inpNume.classList.remove("is-invalid");
        inpDescriere.value = "";
        inpPret.value = inpPret.max;
        valPret.textContent = inpPret.max;
        inpSubcategorie.value = "";
        document.getElementById("mat-oricare").checked = true;
        inpNoutati.checked = false;
        inpLivrare.value = "oricare";
        for (const opt of inpGrupe.options) {
            opt.selected = false;
        }

        // Reafisare toate produsele in ordinea initiala
        for (const art of articoleInitiale) {
            art.style.display = "flex";
            gridProduse.appendChild(art);
        }

        nrProduseSpan.textContent = articoleInitiale.length;
        mesajFaraProduse.classList.add("d-none");
    });
});

// Gestionare stare acordeoane Bootstrap in localStorage (Cerinta bootstrap_js_)
const cheieAcordeoane = "stare-acordeoane-fitcore";
let acordeoaneDeschise = [];
try {
    acordeoaneDeschise = JSON.parse(localStorage.getItem(cheieAcordeoane)) || [];
} catch (e) {
    acordeoaneDeschise = [];
}

document.querySelectorAll(".accordion-collapse").forEach(collapseEl => {
    const idProd = collapseEl.dataset.accId;
    const btn = document.querySelector(`[data-bs-target="#collapse-acc-${idProd}"]`);

    if (acordeoaneDeschise.includes(idProd)) {
        collapseEl.classList.add("show");
        if (btn) {
            btn.classList.remove("collapsed");
            btn.setAttribute("aria-expanded", "true");
        }
    }

    collapseEl.addEventListener("shown.bs.collapse", () => {
        if (!acordeoaneDeschise.includes(idProd)) {
            acordeoaneDeschise.push(idProd);
            localStorage.setItem(cheieAcordeoane, JSON.stringify(acordeoaneDeschise));
        }
    });

    collapseEl.addEventListener("hidden.bs.collapse", () => {
        acordeoaneDeschise = acordeoaneDeschise.filter(id => id !== idProd);
        localStorage.setItem(cheieAcordeoane, JSON.stringify(acordeoaneDeschise));
    });
});