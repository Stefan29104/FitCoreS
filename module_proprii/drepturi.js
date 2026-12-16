/**
 * Obiect ce defineste drepturile posibile ale utilizatorilor sub forma de Symbol-uri unice.
 * @readonly
 * @enum {symbol}
 */
const Drepturi = {
    vizualizareUtilizatori: Symbol("vizualizareUtilizatori"),
    stergereUtilizatori: Symbol("stergereUtilizatori"),
    modificareUtilizatori: Symbol("modificareUtilizatori"),
    cumparareProduse: Symbol("cumparareProduse"),
    vizualizareGrafice: Symbol("vizualizareGrafice"),
    adaugareProduse: Symbol("adaugareProduse"),
    modificareProduse: Symbol("modificareProduse"),
    stergereProduse: Symbol("stergereProduse"),
    vizualizareProduse: Symbol("vizualizareProduse")
};

module.exports = Drepturi;