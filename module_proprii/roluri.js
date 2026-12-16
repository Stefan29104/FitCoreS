const Drepturi = require("./drepturi.js");

/**
 * Clasa de baza pentru rolurile utilizatorilor din aplicatie.
 */
class Rol {
    /**
     * Returneaza tipul/codul implicit al rolului.
     * @returns {string}
     */
    static get tip() {
        return "generic";
    }

    /**
     * Returneaza lista de drepturi asociate rolului.
     * @returns {symbol[]}
     */
    static get drepturi() {
        return [];
    }

    /**
     * Creeaza o instanta de tip Rol.
     */
    constructor() {
        this.cod = this.constructor.tip;
    }

    /**
     * Verifica daca rolul curent detine un anumit drept.
     * @param {symbol} drept - Dreptul verificat din obiectul Drepturi
     * @returns {boolean} True daca detine dreptul, false altfel
     */
    areDreptul(drept) {
        return this.constructor.drepturi.includes(drept);
    }
}

/**
 * Clasa pentru rolul de administrator (are toate drepturile).
 * @extends Rol
 */
class RolAdmin extends Rol {
    /**
     * @returns {string}
     */
    static get tip() {
        return "admin";
    }

    /**
     * @returns {symbol[]}
     */
    static get drepturi() {
        return Object.values(Drepturi);
    }

    constructor() {
        super();
    }

    /**
     * Administratorul detine orice drept din sistem.
     * @param {symbol} drept - Dreptul verificat
     * @returns {boolean}
     */
    areDreptul(drept) {
        return true;
    }
}

/**
 * Clasa pentru rolul de moderator (gestioneaza utilizatorii, fara drepturi pe produse/cumparare).
 * @extends Rol
 */
class RolModerator extends Rol {
    /**
     * @returns {string}
     */
    static get tip() {
        return "moderator";
    }

    /**
     * @returns {symbol[]}
     */
    static get drepturi() {
        return [
            Drepturi.vizualizareUtilizatori,
            Drepturi.modificareUtilizatori,
            Drepturi.stergereUtilizatori
        ];
    }

    constructor() {
        super();
    }
}

/**
 * Clasa pentru rolul de client comun logat.
 * @extends Rol
 */
class RolClient extends Rol {
    /**
     * @returns {string}
     */
    static get tip() {
        return "comun";
    }

    /**
     * @returns {symbol[]}
     */
    static get drepturi() {
        return [
            Drepturi.cumparareProduse,
            Drepturi.vizualizareProduse
        ];
    }

    constructor() {
        super();
    }
}

/**
 * Clasa Factory pentru instantierea rolurilor pe baza codului din baza de date.
 */
class RolFactory {
    /**
     * Creeaza obiectul Rol corespunzator codului primit.
     * @param {string} tip - Codul rolului ("admin", "moderator", "comun")
     * @returns {Rol} Instanta clasei de rol corespunzatoare
     */
    static creeazaRol(tip) {
        switch (tip) {
            case RolAdmin.tip:
                return new RolAdmin();
            case RolModerator.tip:
                return new RolModerator();
            case RolClient.tip:
                return new RolClient();
            default:
                return new RolClient();
        }
    }
}

module.exports = {
    Rol,
    RolAdmin,
    RolModerator,
    RolClient,
    RolFactory
};