# Résultats FDJ

Los resultados del **Loto** y de **EuroMillions** en Gladys: los números del último sorteo, los premios por categoría, la fecha y el bote del próximo sorteo, y lo que ha ganado su propio boleto.

Los resultados proceden de los resultados públicos de la FDJ, los que muestra [fdj.fr](https://www.fdj.fr/jeux-de-tirage/loto/resultats): sin cuenta ni clave. Los sorteos Super Loto y Grand Loto se siguen junto con el Loto.

## Instalación

1. En Gladys, abra **Integraciones** y luego la tienda de integraciones externas.
2. Busque **Résultats FDJ** y haga clic en **Instalar**.
3. Espere a que arranque el contenedor: la integración aparece en la lista.
4. En la pestaña **Descubrimiento**, añada los dispositivos **Loto (FDJ)** y **EuroMillions (FDJ)**. Los resultados solo se leen para los dispositivos añadidos.

## Configuración

Todos los campos son opcionales:

- **Mi boleto de Loto**: 5 números del 1 al 49, luego `+` y el número Chance del 1 al 10, p. ej. `3 5 20 28 31 + 9`.
- **Mi boleto de EuroMillions**: 5 números del 1 al 50, luego `+` y las 2 estrellas del 1 al 12, p. ej. `2 10 16 36 50 + 9 10`.
- **Intervalo de actualización**: cada cuántos minutos se leen los resultados (30 por defecto, de 10 a 720).

El botón **Leer los resultados ahora** muestra los últimos sorteos y comprueba que sus boletos están bien escritos.

El boleto se comprueba solo con el sorteo principal: las opciones (segundo sorteo del Loto, Joker+, Étoile+, My Million) son juegos aparte.

## Dispositivos

Cada juego es un dispositivo con estas funciones de solo lectura:

| Función                | Ejemplo            |
| ---------------------- | ------------------ |
| Último sorteo          | `3 5 20 28 31 + 9` |
| Fecha del sorteo       | `2026-12-05`       |
| Próximo sorteo         | `2026-12-07 20:55` |
| Próximo bote           | `2000000` €        |
| Categoría de mi boleto | `3 + Chance` o `-` |
| Premio de mi boleto    | `37.7` €           |

La categoría y el premio de su boleto se publican en cuanto se conocen los premios del sorteo, unos minutos después de los números.

## Escenas y paneles

**Disparadores** (filtrables por juego):

- **Nuevo sorteo**: se han publicado los números de un nuevo sorteo. Variables: juego, nombre y fecha del sorteo, combinación, números, número Chance o estrellas, bote, número de ganadores del bote.
- **Mi boleto ha ganado**: el boleto de la configuración ha ganado en el último sorteo. Variables: juego, fecha, combinación, categoría, premio, números acertados, Chance o estrellas acertadas.

Cada disparador se produce una sola vez por sorteo, incluso tras un reinicio. El día de la instalación, el sorteo en curso no produce ninguno.

**Acciones**:

- **Leer los resultados FDJ**: lee el último sorteo y el próximo bote de un juego para las acciones siguientes (p. ej. enviar un mensaje con la combinación).
- **Comprobar un boleto**: comprueba cualquier boleto con el último sorteo de un juego; devuelve si ha ganado, su categoría y su premio.

Por ejemplo: disparador «Mi boleto ha ganado» y luego un mensaje con la categoría y el premio.

**Widget**: **Resultados FDJ** muestra, para el juego elegido, el último sorteo, los premios por categoría, el próximo sorteo y su bote, el resultado de su boleto, un botón para actualizar y un enlace a fdj.fr.

## Ayuda

¿Una pregunta o un problema? Pregunte en el [foro de la comunidad Gladys](https://community.gladysassistant.com) o abra una issue en el [repositorio de GitHub](https://github.com/prohand/gladys-resultats-fdj-loto-euromillions/issues).

Esta integración no está afiliada a la FDJ. Prevalecen los resultados oficiales: compruebe siempre un premio en [fdj.fr](https://www.fdj.fr) o en su punto de venta. El juego conlleva riesgos: endeudamiento, aislamiento, adicción.
