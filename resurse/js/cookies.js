/**
 * Seteaza un cookie in browser.
 * @param {string} nume - Numele cookie-ului
 * @param {string} valoare - Valoarea cookie-ului
 * @param {number} timpExpirareMs - Durata de viata in milisecunde (implicit 7 zile)
 */
function setCookie(nume, valoare, timpExpirareMs = 7 * 24 * 60 * 60 * 1000) {
    const dataExp = new Date(Date.now() + timpExpirareMs);
    document.cookie = `${encodeURIComponent(nume)}=${encodeURIComponent(valoare)}; expires=${dataExp.toUTCString()}; path=/`;
}

/**
 * Returneaza valoarea unui cookie dupa nume sau null daca nu exista.
 * @param {string} nume - Numele cookie-ului cautat
 * @returns {string|null} Valoarea cookie-ului sau null
 */
function getCookie(nume) {
    const prefix = `${encodeURIComponent(nume)}=`;
    const vectorCookies = document.cookie.split(";");
    for (let c of vectorCookies) {
        c = c.trim();
        if (c.startsWith(prefix)) {
            return decodeURIComponent(c.substring(prefix.length));
        }
    }
    return null;
}

/**
 * Sterge un cookie dupa nume.
 * @param {string} nume - Numele cookie-ului de sters
 */
function deleteCookie(nume) {
    document.cookie = `${encodeURIComponent(nume)}=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/`;
}

/**
 * Sterge toate cookie-urile setate pe site.
 */
function deleteAllCookies() {
    const vectorCookies = document.cookie.split(";");
    for (let c of vectorCookies) {
        const idx = c.indexOf("=");
        const nume = idx > -1 ? c.substring(0, idx).trim() : c.trim();
        if (nume) {
            document.cookie = `${nume}=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/`;
        }
    }
}

window.addEventListener("DOMContentLoaded", () => {
    const banner = document.getElementById("banner");
    const btnOk = document.getElementById("ok_cookies");

    if (banner) {
        if (getCookie("acceptat_cookies") === "true") {
            banner.style.display = "none";
        } else {
            banner.style.display = "flex";
        }

        if (btnOk) {
            btnOk.addEventListener("click", () => {
                // La prezentare se poate schimba in 5000 (5 secunde) pentru verificare rapida
                const durataO_Saptamana = 7 * 24 * 60 * 60 * 1000;
                setCookie("acceptat_cookies", "true", durataO_Saptamana);
                banner.style.display = "none";
            });
        }
    }

    // Daca suntem pe pagina unui produs individual (/produs/:id), salvam ultimul produs accesat in cookie
    const titluProdusUnic = document.getElementById("titlu-produs-unic");
    if (titluProdusUnic) {
        const infoProdus = JSON.stringify({
            nume: titluProdusUnic.textContent.trim(),
            url: window.location.pathname
        });
        setCookie("ultimul_produs_accesat", infoProdus, 7 * 24 * 60 * 60 * 1000);
    }

    // Afisare pe prima pagina a ultimului produs accesat din cookie
    const zonaUltimulProdus = document.getElementById("afisare-cookie-produs");
    if (zonaUltimulProdus) {
        const valCookie = getCookie("ultimul_produs_accesat");
        if (valCookie) {
            try {
                const dateProd = JSON.parse(valCookie);
                zonaUltimulProdus.innerHTML = `Ultimul produs vizualizat de tine: <a href="${dateProd.url}"><strong>${dateProd.nume}</strong></a>`;
            } catch (e) {
                zonaUltimulProdus.textContent = `Ultimul produs vizualizat: ${valCookie}`;
            }
        } else {
            zonaUltimulProdus.textContent = "Nu ai vizitat încă niciun produs individual.";
        }
    }
});