# Guía completa

[← Volver al README](../README.md)

Web local con tier list de composiciones, objetos, aumentos y emblemas, calculada a partir de partidas reales de jugadores de Diamante II o más, descargadas con la API oficial de Riot.

Requisito: Node 24 o superior (no hay que instalar dependencias para el recolector).

## Fase 1 — Recolector de partidas

### 1. Conseguir la clave de Riot
1. Entra en https://developer.riotgames.com con tu cuenta de Riot.
2. En el panel copia la **Development API Key** (`RGAPI-…`). Caduca cada 24 h: vuelve a regenerarla cuando haga falta.
   - Si quieres una clave que no caduque, en "Register Product" pide una **Personal API Key**.
3. Copia `.env.example` a `.env` y pega tu clave en `RIOT_API_KEY`. El archivo `.env` no se sube a git.

```powershell
Copy-Item .env.example .env
```

### 2. Descargar partidas
```powershell
npm run collect
```
Por defecto recoge durante 30 minutos. Opciones:

| Opción | Qué hace |
|---|---|
| `--minutes 120` | Recoge durante 2 horas |
| `--max-matches 500` | Para tras 500 partidas nuevas |
| `--days 2` | Solo partidas de los últimos 2 días (por defecto 3) |
| `--refresh-ladder` | Vuelve a descargar la lista de jugadores top (se hace solo cada 6 h) |

Ejemplo: `npm run collect -- --minutes 120`

Se puede parar con Ctrl+C sin perder nada. Si se vuelve a ejecutar, solo pide lo nuevo.

**Diamante I-II:** al empezar un set hay muy pocos jugadores en Maestro+ (en EUW, 244 en Solo Q a los 4 días), así que también se descargan Diamante I y II página a página. Cuando Maestro+ tenga suficientes jugadores, quítalos de `RIOT_TIERS` en `.env`.

**Más partidas de Double Up:** en Maestro+ de Double Up hay muy pocos jugadores, así que cuando se guarda una partida de Double Up sus otros 7 jugadores se añaden a la lista (como `double_up_lobby`). De ellos solo se guardan sus partidas de Double Up: sus partidas de Solo Q no se usan, porque pueden ser de una liga más baja.

Se descartan las partidas con bots (todos aparecen con el jugador `BOT`). Si alguna partida no se puede guardar, se salta con un aviso y la recogida sigue.

### 3. Ver lo que hay
```powershell
npm run stats
```
Muestra los jugadores rastreados y las partidas por set, parche y modo (`solo` o `double_up`).

### Prueba sin conexión
```powershell
npm run test:collector
```

## Fase 2 — Datos fijos e iconos

```powershell
npm run static
```
Genera `web/public/data/static.json` y descarga los iconos que falten en `web/public/assets/` (unos 750 iconos, 27 MB). Ejecútalo después de recoger partidas y cada vez que haya parche nuevo.

| Dato | Fuente |
|---|---|
| Nombres en español, coste, iconos de campeones, rasgos, objetos y aumentos | Data Dragon (Riot) |
| Recetas de objetos (componentes) | Community Dragon |
| Rasgos de cada campeón y umbrales de cada rasgo | **Deducidos de nuestras partidas**: ninguna fuente pública los tiene aún para el set 19 |

La deducción mejora cuantas más partidas haya. Si algún campeón queda mal, corrígelo en `data/overrides.json`:
```json
{ "championTraits": { "DA_Galio19": ["DA_Frontman19", "DA_Jazz19"] } }
```

## Fase 3 — Composiciones y tier list

```powershell
npm run analyze
```
Lee las partidas y genera en `web/public/data/`:
- `meta.json`: parche, fecha de la última partida y número de partidas por modo.
- `solo.json` y `double_up.json`: composiciones con tier, campeones, objetos, emblemas, rasgos y, en Double Up, parejas de composiciones.

En `.env`:
- `PATCH_LABEL`: el parche que se muestra en la web (por ejemplo, `19.1b`).
- `PATCH_START`: fecha `AAAA-MM-DD` desde la que contar partidas. Ponla cuando salga un parche nuevo; si está vacía, se usa todo el set.

**Cómo se calculan las composiciones**
1. Cada tablero final se agrupa por rasgo principal y carry (el campeón con más objetos).
2. Los grupos que comparten al menos el 60 % de sus campeones principales se juntan en una sola composición: es la misma aunque cambie quién lleva los objetos.
3. Cada tablero se asigna a la composición con la que más campeones comparte.
4. El tier sale del puesto medio corregido con 20 partidas "de media". Así, una composición con pocas partidas no sube a S por suerte.
   - Solo Q: S ≤ 4,0 · A ≤ 4,25 · B ≤ 4,55 · C ≤ 4,8 · D por encima.
   - Double Up: lo mismo, a mitad de escala sobre el puesto del equipo (1–4).
5. Solo se muestran composiciones con un mínimo de partidas (el 0,3 % de los tableros, con un mínimo de 5).

En Double Up, "top" significa quedar entre las 2 primeras parejas.

**Aumentos relacionados (por afinidad)**

Riot no incluye los aumentos en las partidas del set 19, así que no se pueden ordenar por resultados. Cada composición muestra los aumentos que tienen que ver con ella:
- **Rasgos:** el id del aumento lleva el rasgo (`DA_19_ArcanistCrown` es de Arcanólogo), o el texto nombra el rasgo o su emblema en español y en inglés a la vez.
- **Campeones:** el aumento nombra al carry o a un campeón principal (por ejemplo, «obtienes 1 Swain»).
- **Objetos:** el aumento da un objeto que suelen llevar los carries de la composición.

Cada coincidencia suma según su peso en la composición (rasgo principal, carry, frecuencia del resto) y se muestran los 6 aumentos con más puntos. Si algún día Riot vuelve a publicar los aumentos, el recolector ya los guarda en la tabla `augments`.

**Actualizar todo:**
```powershell
npm run collect; npm run static; npm run analyze
```

## Fase 4 — Web

Instala las dependencias la primera vez:
```powershell
npm install
```
Arranca la web; se abre sola en el navegador en http://localhost:5173:
```powershell
npm run dev
```
O haz doble clic en `start-web.cmd`: arranca la web, o solo la abre si ya está en marcha. Cierra su ventana para apagarla.

- **Tier list:** selector Solo Q / Double Up, filas de S a D y buscador por campeón, rasgo o composición.
- **Detalle de composición:** equipo final, carries con sus combinaciones de objetos, emblemas y, en Double Up, mejores parejas. Además trae una guía generada con los datos:
  - Etiquetas «Reroll» y «3 estrellas» cuando 2 o más campeones baratos (coste 1–3) suelen acabar a 3 estrellas, y el nivel al que se suele llegar.
  - Una descripción con el carry principal y los objetos más usados.
  - Campeones para empezar (los del plan o, si no hay, los más baratos del equipo), prioridad de objetos y los aumentos que mejor encajan.
  - Posicionamiento en un tablero hexagonal: el puesto a mano en el modo editor o, si no hay, según el papel de cada campeón (tanques delante, luchadores en la segunda fila y carries detrás).
  - Cada carry lleva su papel (carry, luchador o tanque), y si ningún carry es tanque se añade el tanque con sus objetos.
- **Idioma:** selector ES / EN en la cabecera; se recuerda la elección. Los nombres de campeones, objetos y rasgos también cambian de idioma.

## Fase 5 — Resto de páginas

Menú bajo la cabecera. Todas las páginas usan los datos del modo elegido (Solo Q o Double Up):
- **Campeones:** todos los del set con su puesto medio y popularidad, con buscador y filtros por coste y rasgo. Cada uno tiene ficha con estadísticas, mejores objetos y composiciones en las que juega.
- **Objetos:** tabla de recetas (componente × componente) y estadísticas de cada objeto por tipo (completos, radiantes, artefactos, emblemas…) con sus mejores portadores. Las recetas de los emblemas no salen porque los datos públicos no las traen para este set.
- **Aumentos:** todos los aumentos con buscador y las composiciones con las que encajan por afinidad.
- **Rasgos:** puesto medio con cada nivel del rasgo, sus campeones y en qué composiciones rinde mejor su emblema.
- **Team builder:** tablero hexagonal de 4×7 como el del juego. Pulsa o arrastra campeones (hasta 10): se colocan solos (tanques delante, carries detrás) y se pueden arrastrar a otra casilla o intercambiar; pulsar uno lo quita. Calcula los rasgos activos, copia el código para el juego y muestra composiciones parecidas. El tablero, con posiciones, se guarda en la URL (se puede compartir) y en el navegador. Desde una composición o un campeón, «Abrir en el team builder» lo carga ya colocado.

La web lee los JSON de `web/public/data/`. Después de `npm run analyze`, basta con recargar la página.

**Copiar el equipo al TFT:** cada composición tiene un botón que copia su código para pegarlo en el planificador de equipos del juego («Pegar equipo»). El formato es `02` + 10 huecos de 3 dígitos hexadecimales (uno por campeón, `000` si está vacío) + el set, por ejemplo `0241044441642743442d40141d431000TFTSet19`.

Riot no publica el número de cada campeón para este set, así que hay que sacarlo una vez por set desde el juego:
1. En el planificador, añade hasta 10 campeones en un orden conocido y copia el código.
2. Guárdalo con:
   ```powershell
   npm run planner -- "<código>" "Galio, Swain, Mel, ..."
   ```
   Los nombres pueden ir en español o en inglés y en el mismo orden en que los añadiste. Si dos campeones se llaman igual, usa el id (por ejemplo `DA_AkaliKDA19`).
3. Ejecuta `npm run static`.

Los números se guardan en `data/team-planner-codes.json`. El botón solo aparece cuando se conocen todos los campeones de la composición.

Para generar una versión estática en `web/dist/`:
```powershell
npm run build
```

## Fase 6 — Actualización automática

**Todo de una vez:**
```powershell
npm run update
```
Recoge partidas durante 45 minutos (`-- --minutes 90` para cambiarlo), actualiza los datos fijos e iconos y regenera la web. Si la recogida falla (clave caducada, Riot caído), la web se regenera igualmente con las partidas que ya hay. Nunca se ejecutan dos a la vez.

**Tarea programada de Windows:**
```powershell
npm run schedule -- --install
```
Crea la tarea «TFT Meta local - actualizar», que ejecuta `update.cmd` cada 3 horas (`--hours 6` para cambiarlo) mientras tu sesión de Windows está abierta, sin mostrar ninguna ventana (`update-hidden.vbs`). Lo que pasa se guarda en `data/update.log`. `npm run schedule` dice cuándo se ejecutó por última vez y `npm run schedule -- --remove` la borra.

**Clave de Riot:** la de desarrollo caduca cada 24 h, así que la tarea fallará cada día hasta que pongas una nueva en `.env`. Para no tener que hacerlo, pide una clave personal (*Personal API Key*) en developer.riotgames.com: no caduca.

**Parches:** las partidas del set 19 no traen el número de parche, así que se detecta con la versión de Data Dragon, que cambia con cada parche (no con los hotfix). Cuando cambia:
- El análisis cuenta desde ese momento. Mientras el parche nuevo tenga menos de 300 partidas en un modo (Solo Q o Double Up), ese modo incluye también las del anterior y la cabecera lo marca con `*`.
- La web muestra «Parche del 14 dic» hasta que le pongas nombre con `npm run patch -- 19.2`.
- Si Data Dragon tarda en publicar el parche, inícialo a mano con la hora de despliegue: `npm run patch -- 19.2 --since 2026-12-16T05:00:00Z`.

El historial está en `data/patches.json`. `PATCH_START` en `.env` sigue sirviendo para forzar una fecha.

**Avisos en la web:** un aviso arriba cuando la clave ha caducado, la última actualización falló, no hay partidas nuevas desde hace más de 12 horas o el parche nuevo aún no tiene nombre.

**Reparto de la recogida:** primero se revisa a los jugadores de la clasificación (Solo Q y Double Up) y después a los encontrados en partidas de Double Up, para que Solo Q no se quede sin partidas nuevas.

## Tendencias del meta

Cada composición compara el tercio de partidas más reciente con el resto:
- **Mejora / Empeora:** su puesto medio ha cambiado al menos 0,2 puestos (0,1 en Double Up), con 15 partidas o más a cada lado y una diferencia que difícilmente sea casualidad (|z| ≥ 2). Los puestos se suavizan hacia la media de la composición.
- **Popularidad ↗ / ↘:** se juega al menos 1,5 veces más (o menos) que antes.
- **Nueva:** antes apenas se jugaba y ahora mucho más.

Dentro de un mismo parche suele haber pocas flechas: es lo esperable. Se notan sobre todo cuando llega un parche nuevo. Salen en la tier list (tarjeta «Tendencias» y junto a cada nombre) y en el detalle de cada composición.

## Habilidades y rasgos

Al pasar el ratón por cualquier campeón o rasgo de la web sale un recuadro:
- **Campeón:** coste, rasgos, habilidad, puesto medio, popularidad y sus 3 objetos más usados en el modo elegido.
- **Rasgo:** qué hace, sus niveles (marcando el que tienes activo en ese tablero) y sus campeones.

La ficha de cada campeón y la página de rasgos muestran el texto completo.

**Textos propios:** `data/texts.json` tiene todos los rasgos listados para escribir a mano qué hacen (`desc`) y cada nivel (`rows`). Tienen prioridad sobre los de Riot; se aplican con `npm run static -- --no-images` o en la siguiente actualización. Si no hay texto en inglés se usa el español. Para habilidades: `"champions": { "DA_Jax19": { "name": "…", "desc": "…" } }`.

Los textos salen de Community Dragon (`collector/descriptions.ts`). Riot los publica un tiempo después de empezar el set: hasta entonces la web lo dice y enseña el resto, y la actualización automática los añade sola en cuanto aparecen. Los números que Community Dragon no trae salen como «?».

## Composiciones desplegables

En la tier list, un clic en una composición la abre debajo con pestañas (inicio rápido, objetos, campeones, aumentos y emblemas); doble clic abre su página completa.

### Plan por fases (early, mid, final y nivel 9)

Riot solo da el tablero de cada jugador al acabar su partida, así que el juego temprano no se puede sacar de las partidas. Los planes se escriben en `data/plans.json`. Los que vienen incluidos son ejemplos basados en guías públicas de [Mobalytics](https://mobalytics.gg/tft/team-comps) y [TFTactics](https://tftactics.gg/tierlist/team-comps/):

```json
{
  "name": "Illbeats · Draven",
  "final": ["DA_Draven19", "DA_Braum19"],
  "early": ["DA_Olaf19"],
  "mid": ["DA_Olaf19", "DA_Draven19"],
  "swaps": [{ "out": [], "in": ["DA_Rell19"] }]
}
```

- `final` sirve para reconocer la composición: `analysis/plans.ts` busca para cada una el plan más parecido (al menos el 60 % de las unidades).
- `early` y `mid` son los equipos de nivel 4 y 6.
- `swaps` son los cambios de nivel 9; con `out` vacío el campeón solo se añade.

Tras cambiarlo, ejecuta `npm run analyze`. Las composiciones sin plan muestran las unidades de nivel 9 y 10 de nuestras partidas (`analysis/stages.ts`). La colocación se hace en el modo editor.

### Iconos de habilidad

No se incluyen en el repositorio. Si guardas `web/public/icons/abilities/<id del campeón>.png`, la web los muestra; sin ellos, enseña la habilidad sin icono.

### Modo editor

El botón «Modo editor» de la cabecera permite recolocar los campeones en el tablero de cada composición y fase: se arrastran, o se pulsa uno y luego su casilla. Cada cambio se guarda solo en `data/board-positions.json`, y «Volver a la sugerida» lo deshace. Las actualizaciones de datos no lo tocan.

Solo se puede editar en el ordenador que ejecuta la web, abriéndola en `localhost`. Quien entre desde otro dispositivo ve las posiciones, pero no el botón, y el servidor rechaza sus cambios (`collector/boards.ts`).

## ¿Qué juego con estos objetos?

Pestaña «¿Qué juego?»: marca los componentes y objetos completos que tienes (hasta 10) y te ordena las composiciones del modo elegido según cuánto los aprovechan.

- Cada composición «quiere» los 3 objetos más usados por cada uno de sus carries en las partidas.
- Con tus componentes se montan primero los objetos que más se usan en esa composición; un componente suelto que es la mitad de un objeto que quiere cuenta la mitad.
- Los objetos principales pesan más que los secundarios y, si dos composiciones están parejas, va antes la de mejor tier.
- La selección queda en la dirección (`#/solo/opener/BFSword.RecurveBow`), así que se puede guardar o compartir. Espátula y sartén no cuentan, porque las recetas de emblemas no vienen en los datos.

### Con 3 emblemas

Para la apertura que da 3 emblemas aleatorios a cada jugador (`#/solo/opener/emblems`): marcas los tuyos y te dice cuál rinde mejor, qué comprar al principio y qué composiciones los aprovechan.

- Riot no dice qué apertura tuvo cada partida. Se detecta porque al menos 7 de los 8 jugadores acaban con 3 o más emblemas (`analysis/emblems.ts`).
- Quien lleva emblemas de sobra suele ir ganando, así que cada emblema se compara solo con los demás de la misma composición, y cuenta más cuánto lo eligen los jugadores ahí (`web/src/data/emblems.js`).

## Buscador de jugadores

Pestaña «Jugadores»: escribe un Riot ID de EUW (`Nombre#TAG`) y verás su rango en Solo Q y Double Up y sus últimas 10 partidas, con puesto, tablero, objetos, rasgos y la composición de la tier list a la que se parece (si comparte al menos el 60 % de las unidades).

- **Solo con `npm run dev` o `npm run preview`.** El propio servidor de Vite pregunta a Riot con la clave de `.env` (`/api/player`, en `collector/player.ts`), así que la clave nunca llega al navegador. Abriendo `dist/` como archivos sueltos no funciona.
- **Cupo de la clave:** la recogida de partidas usa como mucho el 80 % del límite y deja el resto para el buscador. Una búsqueda nueva gasta unas 13 peticiones; las partidas ya vistas se guardan en memoria y repetir la misma búsqueda en 2 minutos no gasta nada.
- Los últimos jugadores buscados se recuerdan en el navegador.

## Qué se guarda (`data/tft.db`, SQLite)
- `matches`: cola (1100 Solo Q, 1160 Double Up), set, parche y JSON completo comprimido.
- `participants`: puesto individual y `team_placement` (en Double Up, puesto de la pareja del 1 al 4).
- `units`: campeones con estrellas y sus 3 objetos.
- `traits`, `augments`: rasgos activos y aumentos.
- `skipped_matches`: partidas ya vistas de otras colas o sets antiguos, para no volver a pedirlas.
