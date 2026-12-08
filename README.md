# Simulador de cajas CS2 · Preview

Sitio estático (HTML, CSS y JavaScript puros, sin build ni librerías) para **abrir cajas de CS2 con dinero ficticio**: se elige el saldo en USD, se abre la caja con una ruleta animada y se juntan skins, cuchillos y guantes en un inventario con estadísticas.

Nada de lo que sale existe en Steam ni tiene valor real. Es solo para vivir la experiencia.

## Qué incluye
- **42 cajas reales de CS2** con su contenido original (más 2 cajas especiales de cuchillos y de guantes) y **1.305 ítems reales** con la imagen oficial de cada skin, cuchillo (con fases Doppler) y guante.
- **Probabilidades reales:** 79,92 % grado militar, 15,98 % restringido, 3,2 % clasificado, 0,64 % encubierto y 0,26 % especial raro. Desgaste según el ancho del rango de float y 10 % de StatTrak™.
- **Sonidos** generados con WebAudio (sin archivos): clics de ruleta que se frenan, acordes que suben según la rareza, estruendo + confeti + destello en encubiertos y dorados, monedas al vender. Botón 🔊 en el encabezado.
- **Upgrader:** elegís ítems del inventario y un premio mayor. Chance = valor puesto ÷ valor del premio × 95 % (5 % de ventaja de la casa), tope 90 %, multiplicador de ×1,1 a ×100. El premio llega en estado «algo desgastada».
- **Blackjack** contra el crupier: apostás skins del inventario (pedir o plantarse, blackjack paga 3:2, el crupier se planta en 17). Si ganás, cobrás en skins del mismo valor.
- **Botón ALL IN:** selecciona todo el inventario como apuesta. Pide confirmación (tocás dos veces) y el crupier reacciona. Hay un botón «Limpiar» para deshacer la selección.
- **Crupier animado:** respira, parpadea, mueve la boca mientras habla (con el texto escribiéndose en el globo) y hace un gesto distinto según la jugada: reparte, piensa, se alegra, se lamenta, se sorprende con un blackjack o se pasa de 21. Las cartas vuelan hasta la mesa una por una, la carta oculta del crupier se da vuelta y la mesa destella en verde, rojo o blanco según el resultado.
- **Propina al crupier:** botones de $1, $5 y $20 que salen del saldo (el crupier agradece distinto según el monto) y un **porro** de $2: al dárselo se le ponen los ojos rojos y medio caídos, aparece el humito y se pone a tirar frases de la calle un rato (habla más lento y grave). Después se le pasa. Si le das demasiados porros seguidos (el límite se sortea entre 4 y 6 por tanda), los ojos se le ponen rojísimos y hay **70 % de probabilidad de que le dé la pálida**: se pone blanco, se marea, se desploma detrás de la mesa unos segundos y vuelve diciendo que no fuma más (casi). En el otro 30 % se queda con los ojos rojos diciendo que está bien. La propina no cambia las probabilidades del juego.
- **Inspección 3D mejorada:** el ítem tiene espesor real (capas), un brillo que recorre solo la silueta según el ángulo, sombra en el piso, aura y destellos en los ítems raros, flotación suave, zoom (rueda, pellizco, botones o teclas +/−), vistas rápidas (frente, lado, dorso), doble toque para reiniciar y giro con flechas del teclado.
- **Voz del crupier:** frases distintas según cada jugada (ES/EN), leídas con la voz de síntesis del navegador (usa una voz «Google» si el dispositivo la tiene; en Chrome y Android suele estar). Botón 🗣️ para silenciarla.
- **Banco (v10):** cada préstamo se registra aparte. Los botones +$100/+$500/+$1.000 y «Aplicar saldo» ahora son deuda con el banco. Al saldar un préstamo de $1.000 o más, el límite de crédito sube **+$5.000** si lo pagaste en 15 min o menos (y después de al menos 1 min) y **+$3.000** si tardaste más. Los pagos van a los préstamos más viejos primero y las ventas/ganancias pagan deuda solas.
- **Cajas especiales (v11):** la caja Exclusivos y la nueva **Caja de Agentes** ($75, 6 agentes con rareza y precio) están en la lista de cajas (filtro «Especiales») y se abren con la misma ruleta, ×5/×10/×25, ALL IN y modo rápido. Los agentes que salen se desbloquean en el selector.
- **Interés del banco (v11):** cada 25 min cada préstamo suma entre 3 % y 10 % (sorteado) sobre lo que queda por pagar. Si se cierra la página, al volver se cobran como máximo 12 períodos. Pagar en 15 min o menos evita el interés.
- **Exclusivos:** 14 materiales (se sumaron platino, rubí, esmeralda, zafiro, amatista, titanio, hierro y carbón) con icono PNG propio.
- **Skins sin foto:** 12 skins usan ilustraciones PNG propias en `img/skins/` con crédito debajo y sección «Créditos de imágenes» al final.
- Saldo a tu medida, apertura ×1/×5/×10/×25, inventario con búsqueda y orden, estadísticas, ES/EN, modo claro/oscuro y 6 colores.

## Archivos
| Archivo | Para qué sirve |
|---|---|
| `index.html` | Página, encabezado, secciones, crupier y ventana de contenido de cada caja |
| `styles.css` | Temas (variables CSS y atributos `data-mode` / `data-ac`), ruleta, grillas y adaptación a celular |
| `data.js` | Catálogo generado: rarezas, desgastes, 1.305 ítems con imagen y precio, cajas reales y textos ES/EN |
| `script.js` | Lógica: estado, sorteo, ruleta, ventas, estadísticas e ilustraciones |
| `og-image.png` | Imagen que se ve al compartir el link en redes y mensajes |

## Cómo probarlo y publicarlo
**Probar en local:** abrí `index.html` en un navegador.

**Publicar en GitHub Pages:**
1. Subí el contenido de la carpeta a un repositorio.
2. En *Settings → Pages*, elegí la rama principal y la carpeta raíz.
3. Cuando cambies `script.js`, `data.js` o `styles.css`, subí el número `?v=` de sus enlaces en `index.html` para evitar que el navegador use una versión vieja guardada.
4. Para que se vea la imagen al compartir el link, agregá en el `<head>` de `index.html` estas dos líneas con tu dirección real (las redes piden una dirección completa):
   `<meta property="og:image" content="https://TU-USUARIO.github.io/TU-REPO/og-image.png">` y `<meta property="og:url" content="https://TU-USUARIO.github.io/TU-REPO/">`

## Cómo está armado
- **Sin dependencias:** cero librerías y sin íconos externos. Lo único que se pide a otro sitio es la tipografía (Google Fonts), con `preconnect` y una tipografía de respaldo.
- **Imágenes:** URL del CDN de Steam (prefijo común en `IMGB`) con respaldo SVG propio si falla la carga.
- **Estado único:** un objeto `S` (saldo, inventario, historial y preferencias) se guarda en `localStorage` con un pequeño retraso para no escribir en cada clic, y todo está dentro de `try/catch`.
- **Temas:** colores como variables CSS. El modo y el acento se aplican con un script mínimo en el `<head>`, antes de pintar, para evitar el parpadeo.
- **Inventario liviano:** se muestran 48 ítems por vez ("Ver más"), con `content-visibility:auto` en cada tarjeta y un solo manejador de clics para toda la página.
- **Accesibilidad:** foco visible, botones reales, `aria-live` en la ruleta, ventana nativa `<dialog>` y `prefers-reduced-motion` (la animación se acorta si el sistema lo pide).
- **Sumar una caja:** agregá un objeto a `CASES` en `data.js` (nombre, precio, contenido por rareza, y cuchillos o guantes posibles). Para sumar skins, agregalas como `Arma|Skin` en la rareza que corresponda; los precios de skins puntuales están en `PX`.

## Créditos y aviso
Cartas del blackjack: [Vector Playing Cards](https://code.google.com/p/vector-playing-cards/) (dominio público), en PNG desde [hayeah/playing-cards-assets](https://github.com/hayeah/playing-cards-assets) (MIT), en `img/cards/`. El crupier (`img/dealer.png`) es una ilustración propia.

Imágenes de ítems y cajas: © Valve Corporation (Steam / Counter-Strike 2), tomadas del proyecto abierto [ByMykel/CSGO-API](https://github.com/ByMykel/CSGO-API) (licencia MIT). Las imágenes se cargan desde el CDN de Steam, así que hace falta internet; si una no carga se dibuja una ilustración de respaldo. Proyecto de fans sin relación con Valve. Los precios son aproximados y nada tiene valor real.

## Derechos
© 2026 [tu nombre o alias].


## Actualización v12
- Banco con crédito inicial máximo de $10.000; cada medalla suma $3.000 al límite.
- Las ganancias de ventas y premios en efectivo amortizan automáticamente la deuda antes de incrementar el saldo.
- Cada medalla entrega $3.000.
- Caja Exclusivos con drops de oro, diamante, plata, cobre, bronce y 50 litros de petróleo.
- Galería cosmética de agentes y nuevos recursos PNG locales.
- El catálogo incluye más de 1.300 skins; sus miniaturas de Steam se sirven en PNG y tienen fallback PNG local. Los nuevos recursos también son PNG.
- Se incorporaron cinco skins premium adicionales a la caja Exclusivos: AWP | Medusa, AUG | Akihabara Accept, AWP | The Prince, M4A1-S | Knight y Negev | Mjölnir (drops especiales de baja probabilidad).
