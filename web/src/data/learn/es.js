/**
 * "Learn to play" lessons in Spanish. Each chapter is a list of blocks:
 *   { p }      paragraph (**bold** allowed)
 *   { list }   bullet list
 *   { steps }  numbered list
 *   { tip }    pro tip box          { warn } warning box
 *   { glossary } [term, meaning] pairs
 *   { augments } augments with a note: { id, note }
 *   { table }  { head, rows }       { widget } interactive example by name
 */
export default [
    {
        id: 'basics', group: 'start', icon: 'DA_ClearMind', title: '¿Qué es TFT?',
        intro: 'Un juego de estrategia para 8 jugadores en el que compras campeones, los colocas en un tablero y pelean solos.',
        blocks: [
            { p: 'En **Teamfight Tactics** juegas contra otros 7 jugadores. Cada ronda compras campeones en una tienda, los colocas en tu tablero y, cuando empieza el combate, **luchan solos**: tú no controlas nada durante la pelea. Tu trabajo es preparar el mejor equipo posible antes de cada combate.' },
            { p: 'Todos empezáis con **100 de vida**. Cada vez que pierdes un combate, pierdes vida. El último jugador vivo gana, pero en partidas clasificatorias **quedar entre los 4 primeros ya cuenta como buena partida** (sumas puntos).' },
            { list: [
                '**Campeones**: las piezas que compras. Cuestan de 1 a 5 de oro; los caros son más fuertes.',
                '**Rasgos**: cada campeón pertenece a varios grupos. Si juntas varios del mismo grupo, todos ganan una bonificación.',
                '**Objetos**: se los das a tus campeones para hacerlos más fuertes.',
                '**Oro**: lo ganas cada ronda y lo gastas en campeones, en subir de nivel o en refrescar la tienda.'
            ] },
            { tip: 'No intentes aprenderlo todo en la primera partida. Elige **una composición** de la tier list, intenta montarla y fíjate en qué falla. Así es como aprenden incluso los mejores jugadores.' }
        ]
    },
    {
        id: 'champions', group: 'start', icon: 'DA_KDA19_StarPower', title: 'Campeones y estrellas',
        intro: 'Con 3 copias iguales, un campeón sube de estrella y se vuelve mucho más fuerte.',
        blocks: [
            { p: 'Si compras **3 copias del mismo campeón**, se fusionan en una versión de **2 estrellas**, con más vida y más daño. Con 3 copias de 2 estrellas (9 en total) consigues **3 estrellas**, muchísimo más fuerte. Y con 27 copias existen incluso las **4 estrellas** (lo verás en «3 y 4 estrellas»).' },
            { widget: 'starup' },
            { list: [
                'Un campeón de **2 estrellas de coste 1** suele ser más fuerte que uno de **1 estrella de coste 2**.',
                'Los campeones que ya tienes se **iluminan en la tienda** cuando vuelven a salir.',
                'El banquillo (abajo) guarda campeones que no están jugando. Úsalo para ir juntando copias.',
                'Hay un número limitado de copias de cada campeón para los 8 jugadores. Si otro jugador busca el mismo, os las quitáis.'
            ] },
            { table: { head: ['Coste', 'Copias de cada campeón en el pool'], rows: [['1 de oro', '30'], ['2 de oro', '25'], ['3 de oro', '18'], ['4 de oro', '10'], ['5 de oro', '9']] } },
            { p: '**Novedad de este set (Set 19)**: algunos campeones están **bloqueados** al empezar la partida y aparecen en la tienda cuando cumples una condición (por ejemplo, «Annie de 2 estrellas con 1 objeto» desbloquea a Tibbers). En nuestra web, la condición sale en la ficha de cada campeón, marcada con un candado.' },
            { tip: 'Si tu composición se basa en campeones baratos de 3 estrellas («reroll»), quédate en un nivel bajo y gasta el oro en refrescar la tienda. Si se basa en campeones caros, sube de nivel.' }
        ]
    },
    {
        id: 'traits', group: 'start', icon: 'DA_WeStickTogether', title: 'Rasgos y sinergias',
        intro: 'Juntar campeones que comparten rasgos es la clave de un buen equipo.',
        blocks: [
            { p: 'Cada campeón tiene **2 o 3 rasgos** (por ejemplo, un grupo musical como K/DA y una clase como Guardaespaldas). A la izquierda de la pantalla ves los rasgos de tu tablero y cuántos campeones llevas de cada uno.' },
            { list: [
                'Los rasgos se activan al llegar a un número de campeones (2, 4, 6…). Cada nivel da una bonificación mayor.',
                'Los colores indican el nivel: **bronce**, **plata**, **oro** y **prismático**.',
                'Solo cuentan los campeones **en el tablero**, no los del banquillo, y cada campeón distinto cuenta una vez.',
                'Los **emblemas** son objetos que dan un rasgo extra al campeón que los lleva.'
            ] },
            { p: 'Una **sinergia** es cuando varios rasgos se apoyan entre sí: por ejemplo, tanques delante que protegen y un campeón que hace mucho daño detrás. Así se ve una composición real de nuestra tier list:' },
            { widget: 'traitExample' },
            { tip: 'Una composición suele tener **un carry** (el que hace el daño y lleva los mejores objetos), **tanques** delante y campeones que activan rasgos. No hace falta activar todos los rasgos: es mejor tener pocos bien activados.' }
        ]
    },
    {
        id: 'items', group: 'start', icon: 'DA_ComponentQuest', title: 'Objetos',
        intro: 'Dos componentes forman un objeto completo. Los objetos son lo que más fuerza da en la partida.',
        blocks: [
            { p: 'Los monstruos y el carrusel te dan **componentes** (espada, arco, vara…). Si pones **dos componentes** en un campeón, se combinan en un **objeto completo**. Cada campeón puede llevar **3 objetos**.' },
            { list: [
                'Haz clic derecho en un objeto en el juego para ver en qué se convierte con cada componente.',
                'La página **Objetos** de esta web tiene la tabla de recetas completa.',
                'Los **carries** quieren objetos de daño; los **tanques**, objetos de vida y resistencias.',
                'Si te equivocas, en las rondas de monstruos suelen salir **removedores** para quitar objetos.'
            ] },
            { warn: 'Error típico de principiante: **guardar componentes** esperando el objeto perfecto. Un objeto «normal» ahora te ahorra mucha vida. Si tienes 4 o más componentes en el banquillo, combínalos.' },
            { tip: 'Usa la pestaña **¿Qué juego?** de esta web: marcas los componentes que te han salido y te dice qué composiciones los aprovechan mejor.' }
        ]
    },
    {
        id: 'economy', group: 'start', icon: 'DA_GoldDestiny', title: 'Economía: el oro',
        intro: 'Gestionar bien el oro es lo que más diferencia a un jugador nuevo de uno bueno.',
        blocks: [
            { p: 'Cada ronda ganas oro de cuatro formas:' },
            { list: [
                '**Ingreso base**: 5 de oro por ronda (algo menos en las primeras rondas).',
                '**Interés**: 1 de oro extra por cada 10 que tengas guardados, hasta un máximo de **5 con 50 de oro**.',
                '**Rachas**: ganar o perder varias rondas seguidas da oro extra (de +1 a +3).',
                '**Ganar el combate**: 1 de oro extra.'
            ] },
            { widget: 'interest' },
            { table: { head: ['Racha (ganando o perdiendo)', 'Oro extra'], rows: [['De 2 a 4 seguidas', '+1'], ['5 seguidas', '+2'], ['6 o más', '+3']] } },
            { p: 'Por eso los buenos jugadores intentan **llegar a 50 de oro** y gastar solo lo que sobra por encima. Con 50 guardados ganas 5 de interés cada ronda: es como tener un campeón gratis cada ronda.' },
            { list: [
                '**Refrescar la tienda (roll)** cuesta 2 de oro y te enseña 5 campeones nuevos.',
                '**Comprar experiencia** cuesta 4 de oro y da 4 puntos de experiencia.',
                '**Vender** un campeón te devuelve su coste (los de 2 y 3 estrellas, algo menos que lo que pagaste).'
            ] },
            { warn: 'El error más común: **refrescar la tienda sin un objetivo**. Antes de gastar, piensa qué campeón buscas. Si no lo sabes, guarda el oro.' },
            { tip: 'Si te queda poca vida, **gasta todo el oro** para hacerte fuerte: el oro no sirve de nada si quedas eliminado.' }
        ]
    },
    {
        id: 'first-game', group: 'start', icon: 'DA_KickStart', title: 'Tu primera partida',
        intro: 'Elige una de estas composiciones y ten esta página abierta al lado mientras juegas.',
        blocks: [
            { p: 'La partida va por **fases**: la ronda «3-2» es la segunda de la fase 3. Esto es lo que tienes que hacer en cada una. No pasa nada si no sale perfecto: la primera es para aprender.' },
            { widget: 'firstGame' },
            { tip: 'No te agobies con los aumentos: si dudas, elige uno que te dé **oro u objetos**. Y si aparece una palabra rara, está en el **Diccionario**.' }
        ]
    },
    {
        id: 'glossary', group: 'basics', icon: 'DA_MagicRoll', title: 'Diccionario del jugador',
        intro: 'Las palabras que vas a oír todo el rato. Muchas vienen del inglés. No hace falta aprenderlas: vuelve aquí cuando no entiendas una.',
        blocks: [
            { glossary: [
                ['Carry', 'El campeón que hace el daño. Lleva los mejores objetos.'],
                ['Tanque (frontline)', 'Los de delante, que aguantan los golpes.'],
                ['Compo', 'Composición: el equipo que quieres montar.'],
                ['Meta', 'Lo que mejor funciona en el parche actual. Es lo que ves en la tier list.'],
                ['Roll / rollear', 'Pagar 2 de oro para cambiar la tienda.'],
                ['Roll down', 'Gastar casi todo el oro de golpe refrescando la tienda.'],
                ['Reroll', 'Compo de campeones baratos a 3 estrellas: te quedas en un nivel bajo y vas refrescando.'],
                ['Hitear', 'Que te salga el campeón que buscabas.'],
                ['Highroll / lowroll', 'Tener muy buena suerte / muy mala suerte.'],
                ['Econ', 'Economía: guardar oro para ganar interés.'],
                ['Streak', 'Racha de victorias o derrotas seguidas. Da oro extra.'],
                ['Pool', 'La reserva de copias de cada campeón, compartida por todos los jugadores.'],
                ['Contestear', 'Ir a por los mismos campeones que otro jugador.'],
                ['Holdear', 'Guardar copias en el banquillo, a veces solo para que no las tenga un rival.'],
                ['Banquillo (bench)', 'La fila de abajo, con los campeones que no pelean.'],
                ['Slamear', 'Hacer un objeto ya, aunque no sea el perfecto, para ser fuerte ahora.'],
                ['BiS', '«Best in slot»: los 3 objetos ideales de un campeón.'],
                ['Emblema', 'Objeto que da un rasgo extra a quien lo lleva.'],
                ['Flex', 'Jugar lo que te vaya saliendo, en vez de ir siempre a por la misma compo.'],
                ['Pivotar', 'Cambiar de compo a mitad de partida.'],
                ['Scoutear', 'Mirar los tableros de los demás.'],
                ['Wincon', 'Condición de victoria: aquello con lo que piensas ganar.'],
                ['Top 4', 'Quedar entre los 4 primeros. Ya cuenta como buena partida.']
            ] }
        ]
    },
    {
        id: 'stages', group: 'basics', icon: 'DA_Expedition', title: 'Cómo va una partida',
        intro: 'La partida se divide en fases (stages) y cada fase en rondas. Saber qué toca en cada momento te da mucha ventaja.',
        blocks: [
            { p: 'Las rondas se nombran como **fase-ronda**: «2-1» es la primera ronda de la fase 2. La partida suele durar entre 30 y 40 minutos.' },
            { widget: 'stages' },
            { list: [
                '**Fase 1 (1-1 a 1-4)**: luchas contra monstruos (minions). Sueltan objetos y oro. Es un calentamiento.',
                '**Rondas contra jugadores**: a partir de la fase 2 te enfrentas a otros jugadores. Si pierdes, pierdes vida.',
                '**Carrusel (x-4)**: todos eligen gratis un campeón con un objeto. Primero eligen los que menos vida tienen.',
                '**Monstruos (x-7)**: al final de cada fase hay una ronda contra monstruos que suelta botín.',
                '**Aumentos (2-1, 3-2 y 4-2)**: eliges una mejora entre tres que dura toda la partida.'
            ] },
            { tip: 'En el carrusel suele ser mejor coger un **buen componente** (el objeto que lleva el campeón) que el campeón en sí. Los objetos son lo que más fuerza da al principio.' }
        ]
    },
    {
        id: 'levels', group: 'basics', icon: 'DA_LevelUp', title: 'Niveles y tienda',
        intro: 'Tu nivel decide cuántos campeones puedes poner en el tablero y qué campeones salen en la tienda.',
        blocks: [
            { p: 'Con **nivel 6** puedes tener 6 campeones en el tablero; con nivel 8, 8. Ganas 2 de experiencia por ronda y puedes comprar más (4 de oro = 4 de experiencia).' },
            { p: 'Lo más importante: **cuanto más nivel, más probable es ver campeones caros** en la tienda. Elige un nivel para ver qué sale:' },
            { widget: 'odds' },
            { p: 'Un ritmo de subida habitual para empezar:' },
            { table: { head: ['Ronda', 'Nivel', 'Qué hacer'], rows: [
                ['2-1', '4', 'Sube al empezar la fase 2'],
                ['2-5', '5', 'Sube si no pierdes el interés'],
                ['3-2', '6', 'Momento clásico para refrescar un poco y estabilizar'],
                ['4-1', '7', 'Sube y busca campeones de coste 3'],
                ['4-2 / 4-5', '8', 'El gran momento: refresca la tienda buscando tus campeones de coste 4'],
                ['5-1 o más', '9', 'Si tienes vida y oro, busca los campeones de coste 5']
            ] } },
            { tip: 'Para buscar un campeón de **coste 4**, el mejor nivel es el **8**. Para uno de **coste 3**, el 7. Para uno de **coste 1 o 2** a 3 estrellas, quédate en 5 o 6.' }
        ]
    },
    {
        id: 'augments', group: 'basics', icon: 'DA_AugmentedPower', title: 'Aumentos',
        intro: 'Tres veces por partida eliges una mejora poderosa entre tres opciones.',
        blocks: [
            { p: 'En las rondas **2-1, 3-2 y 4-2** te ofrecen 3 **aumentos**. Pueden darte oro, objetos, campeones o bonificaciones para todo tu equipo. Puedes refrescar las opciones un número limitado de veces.' },
            { list: [
                '**Plata, oro y prismático**: indican lo fuerte que es el aumento.',
                'Al principio de la partida, los aumentos de **economía** (oro, objetos) suelen ser seguros.',
                'Más tarde, elige los que **encajan con tu composición** (por ejemplo, un emblema de tu rasgo principal).',
                '**Este set** tiene aumentos de **Gira prismática**: te dan campeones de un grupo musical y una misión que, si la completas, da una gran recompensa.'
            ] },
            { tip: 'En la pestaña **Aumentos** de esta web puedes ver con qué composiciones encaja cada aumento.' }
        ]
    },
    {
        id: 'positioning', group: 'basics', icon: 'DA_HoldTheLine', title: 'Colocación: dónde pones a cada uno',
        intro: 'El mismo equipo puede ganar o perder según cómo lo coloques. Es gratis y solo cuesta unos segundos.',
        blocks: [
            { p: 'Tu tablero tiene 4 filas. La de arriba es la que choca con el enemigo. Prueba los tres casos:' },
            { widget: 'positioning' },
            { list: [
                '**Tanques**: delante. Cada campeón ataca a lo que tiene más cerca, así que serán los primeros en recibir.',
                '**Carry a distancia**: última fila, en una esquina.',
                '**Carry cuerpo a cuerpo**: segunda fila, justo detrás de un tanque, para que no reciba él los primeros golpes.',
                '**Apoyos**: cerca del carry si dan escudos o curan.'
            ] },
            { tip: 'A partir de la fase 4, antes de cada combate mira **dónde tiene el carry tu próximo rival** y recoloca a los tuyos. Muy poca gente lo hace al empezar, y gana partidas.' }
        ]
    },
    {
        id: 'plan', group: 'basics', icon: 'DA_CarveAPath', title: 'Tu plan de partida',
        intro: 'Una forma sencilla de jugar tus primeras partidas, paso a paso.',
        blocks: [
            { steps: [
                '**Antes de empezar**: mira la tier list y elige 2 o 3 composiciones que te gusten. Fíjate en su carry y en sus objetos.',
                '**Fase 1**: compra los campeones que formen parejas y pon los objetos en quien los aproveche.',
                '**Fase 2**: compra campeones fuertes aunque no sean de tu composición. Ve juntando oro hacia 50.',
                '**Fase 3**: mira qué objetos y campeones te han salido y elige la composición que mejor encaje.',
                '**Fase 4**: sube a nivel 8 y refresca la tienda para montar tu composición final.',
                '**Fase 5 en adelante**: mejora tu equipo (más estrellas, nivel 9) y ajusta la colocación.'
            ] },
            { p: '**Colocación básica**: los **tanques delante** (primera fila), los **carries detrás** en una esquina, protegidos. Si un rival tiene asesinos que saltan a tu fila de atrás, mueve a tu carry.' },
            { tip: 'Al pulsar una composición en la tier list se despliega con la colocación, los objetos y los campeones. Úsala como «chuleta» durante la partida.' }
        ]
    },
    {
        id: 'mistakes', group: 'basics', icon: 'DA_ClutteredMind', title: 'Errores típicos',
        intro: 'Los fallos que más vida y oro cuestan al empezar, y cómo evitarlos.',
        blocks: [
            { list: [
                '**Refrescar sin objetivo**: gastas el oro y no mejoras. Busca campeones concretos.',
                '**No llegar a 50 de oro**: pierdes mucho interés a lo largo de la partida.',
                '**Guardar componentes**: un objeto ahora vale más que el objeto perfecto dentro de 5 rondas.',
                '**Repartir los objetos**: concentra los buenos en tu carry; un campeón con 3 objetos vale más que tres con 1.',
                '**Activar rasgos por activar**: 3 rasgos bien activados ganan a 6 rasgos a medias.',
                '**Olvidar colocar a los campeones nuevos**: revisa siempre el tablero antes de que empiece el combate.',
                '**Morir con oro**: si te queda poca vida, gástalo todo.'
            ] },
            { tip: 'Después de cada partida, piensa en **una sola cosa** que harías distinto. Mejorar poco a poco funciona mejor que intentar arreglarlo todo a la vez.' }
        ]
    },
    {
        id: 'high-stars', group: 'basics', icon: 'DA_StarOfTheShow', title: '3 y 4 estrellas: ganar la partida',
        intro: 'Hay campeones que, a 3 o 4 estrellas, deciden la partida ellos solos. Es una forma de ganar por sí misma.',
        blocks: [
            { p: 'No todos los campeones de 3 estrellas valen lo mismo: **cuanto más caro es el campeón, más bestia es**.', stat: 'Esto es lo que pasa en las partidas de Solo Q de Diamante o más que analiza esta web:' },
            { stat: true, table: { head: ['Si acabas con…', 'Quedas 1.º', 'Quedas top 4', 'Cada cuánto se ve'], rows: [
                ['Coste 1 o 2 a 3 estrellas', '16-19%', '53%', 'Muy a menudo'],
                ['Coste 3 a 3 estrellas', '17%', '59%', 'A menudo'],
                ['Coste 4 a 3 estrellas', '90%', '99%', 'Menos de 1 de cada 100 tableros'],
                ['Coste 5 a 3 estrellas', '97%', '100%', '1 de cada 2.000 tableros']
            ] } },
            { list: [
                '**Coste 4 a 3 estrellas**: superpoderoso y muchas veces es tu **condición de victoria**. Necesitas 9 de las 10 copias que existen, así que solo sale si casi nadie más juega ese campeón.',
                '**Coste 5 a 3 estrellas**: básicamente has ganado. Es complicadísimo: necesitas **las 9 copias que hay** en la partida (o duplicadores).',
                '**4 estrellas**: sí, existen. Se forman con 3 copias de 3 estrellas, es decir, **27 copias** del mismo campeón. Lo normal es que sea uno de coste 1 o 2.'
            ] },
            { p: '**¿Cuándo ir a por un coste 4 a 3 estrellas?** Cuando ya tienes 6 o 7 copias, vas a nivel 8 o 9, te sobra oro y nadie más lo lleva. Mira los tableros y banquillos rivales antes de gastar (lo explica la lección siguiente).' },
            { p: '**Cómo llegar a 4 estrellas.** Solo comprando en la tienda es casi imposible. Lo hacen posible los aumentos que te regalan copias del mismo campeón. Los dos primeros son los más directos:' },
            { augments: [
                { id: 'DA_WorththeWait', note: 'Un campeón de coste 1 al azar y **otra copia cada ronda** hasta el final.' },
                { id: 'DA_WorththeWaitII', note: 'Igual, pero con uno de **coste 2**, y empiezas con 2 copias.' },
                { id: 'DA_StarOfTheShow', note: 'Un coste 1 de 2 estrellas y, en la 3-1, **6 copias más**: ya lo tienes a 3 estrellas.' },
                { id: 'DA_DoubleTrouble', note: 'Cada vez que subes un campeón a 3 estrellas, te da **una copia de 2 estrellas**.' },
                { id: 'DA_CaretakersAlly', note: 'Un coste 2 y **otra copia cada vez que subes de nivel**. Ayuda, pero sola no basta.' },
                { id: 'DA_Cloning', note: 'Una copia de un campeón **al azar** de tu tablero tras cada combate contra un jugador.' }
            ] },
            { p: '**El otro camino es K/DA**: si llegas a su nivel prismático, **todos tus campeones de K/DA suben a 4 estrellas**, también los de coste 4 y 5.' },
            { tip: 'Con «La espera merece la pena», **no vendas copias** y compra también las que salgan en la tienda. Dale objetos a ese campeón y monta el equipo a su alrededor.', stat: 'Los pocos jugadores de Solo Q que acaban con un 4 estrellas de coste 1 o 2 ganan casi la mitad de las veces.' },
            { tip: 'En **Double Up** es más fácil: tu compañero puede enviarte copias con el cañón.', stat: 'Un coste 4 a 3 estrellas aparece en unos 5 de cada 100 tableros, y esa pareja gana el 73% de las veces.' },
            { warn: 'No lo persigas a ciegas. Si gastas todo el oro buscando la última copia y no sale, te quedas con un equipo flojo. Primero asegura un tablero fuerte a 2 estrellas.' }
        ]
    },
    {
        id: 'contest', group: 'basics', icon: 'DA_Pilfer', title: 'Contestear: pelear por copias',
        intro: 'Los 8 jugadores compráis de la misma reserva de campeones (la «pool»). Si otro tiene tus copias, a ti no te salen.',
        blocks: [
            { p: '**Contestear** es ir a por los mismos campeones que otro jugador. Para un 3 estrellas hacen falta 9 copias, así que esto es lo que queda para ti si un rival ya lo ha conseguido:' },
            { table: { head: ['Coste', 'Copias en total', 'Quedan si un rival lo tiene a 3★', '¿Puedes hacerlo tú también?'], rows: [
                ['1', '30', '21', 'Posible, pero te costará mucho más oro'],
                ['2', '25', '16', 'Difícil'],
                ['3', '18', '9', 'Casi imposible: necesitas todas las que quedan'],
                ['4', '10', '1', 'No'],
                ['5', '9', '0', 'No']
            ] } },
            { p: '**Si alguien ya juega tu composición de reroll, normalmente no renta contestearla.** Cada copia que él tiene es una menos en tu tienda, y los demás jugadores también se llevan alguna suelta. Los **duplicadores** ayudan, pero son pocos: no cuentes con ellos.' },
            { list: [
                '**Mira los tableros y banquillos rivales** en la fase 2 y al principio de la 3, antes de decidirte.',
                'Si otro va por delante (más copias o más oro), **cambia de plan** cuanto antes.',
                'Si vas tú claramente por delante, sigue: el que tiene el problema es él.'
            ] },
            { p: '**Si buscas un coste 4 a 3 estrellas y te guardan copias, déjalo.** Hay 10 copias y necesitas 9: si entre todos los rivales tienen **2 o más**, ya no puedes completarlo. Si ves que las tienen en el banquillo y no las van a soltar, vende las que te sobran y gasta ese oro en mejorar el resto del equipo. Quédate con tu versión de 2 estrellas si la estás usando.' },
            { p: '**Y tú haz lo mismo con ellos.** Si un rival tiene 6 o más copias de un coste 4, compra las que te salgan y guárdalas en el banquillo:' },
            { list: [
                '**Coste 4**: con **2 copias** guardadas ya no puede llegar a 3 estrellas.',
                '**Coste 5**: basta con **1 copia**.',
                '**Coste 1 a 3**: no suele compensar, tendrías que guardar demasiadas.',
                'Es barato: un campeón de 1 estrella se vende por lo mismo que te costó. Solo pierdes el hueco y, quizá, algo de interés.'
            ] },
            { warn: 'Al **vender** un campeón, sus copias vuelven a la pool, y las de un jugador eliminado también. No sueltes las que estás guardando hasta que ese rival caiga o deje de buscarlas.' },
            { tip: 'En las últimas rondas, dedica unos segundos a mirar los banquillos. Evitar un coste 4 a 3 estrellas rival puede darte la partida.', stat: 'Quien lo consigue gana el 90% de las veces.' }
        ]
    },
    {
        id: 'du-basics', group: 'double', icon: 'DA_DuoQueue', title: 'Double Up: lo básico',
        intro: 'El modo por parejas: 4 equipos de 2 jugadores, con una sola vida compartida.',
        blocks: [
            { p: 'En **Double Up** juegan 8 jugadores en **4 parejas**. Cada uno tiene su propio tablero, pero **la vida es compartida**: si cualquiera de los dos pierde un combate, pierde vida el equipo. Nunca te enfrentas a tu compañero.' },
            { list: [
                '**Vida compartida**: la primera vez que vuestro equipo llegaría a 0, se queda con **1 de vida**. La siguiente derrota os elimina.',
                '**Clasificatoria**: quedar **1.º o 2.º** (de 4 equipos) nunca resta puntos.',
                '**Rendirse**: solo en equipo, a partir de los 10 minutos.'
            ] },
            { table: { head: ['Fase', '2', '3', '4', '5', '6', '7'], rows: [['Daño base al perder', '3', '5', '7', '10', '12', '17']] } },
            { tip: 'Como la vida es de los dos, **perder al principio duele el doble**. Intentad que al menos uno de los dos gane sus combates en la fase 2 y 3.' }
        ]
    },
    {
        id: 'du-cannon', group: 'double', icon: 'DA_BirthdayPresent', title: 'El cañón y los regalos',
        intro: 'Cómo pasarle campeones y objetos a tu compañero.',
        blocks: [
            { p: 'El **cañón de equipo** ocupa la novena casilla de tu banquillo y funciona desde la ronda 1-3. Sirve para dos cosas:' },
            { widget: 'cannon' },
            { list: [
                '**Enviar campeones**: solo de **1 estrella**. Después el cañón se recarga: **2 rondas** si enviaste un campeón de coste 1, **3 rondas** si era de coste 2 o 3, y **5 rondas** si era de coste 4 o 5.',
                '**Intercambiar objetos**: uno por uno y del mismo tipo: **componente por componente** u **objeto completo por objeto completo**. Los intercambios no tienen límite ni recarga, incluso con el cañón recargando.'
            ] },
            { p: '**Armería de ayuda**: en la ronda 3 de las fases 3 a 7 uno de los dos recibe una armería para regalar a su compañero, y el otro la recibe en la ronda 6. Ofrece oro o componentes, y la segunda de cada fase puede traer objetos completos o emblemas. **Regalar no cuesta nada**, así que úsala siempre.' },
            { warn: 'En Double Up **salen menos componentes** de los monstruos, porque se pueden intercambiar. Un componente que te sobra es moneda de cambio para tu compañero.' },
            { tip: 'Envía un campeón cuando **complete una pareja de 2 estrellas** en el tablero de tu compañero. Enviar campeones sueltos sin motivo bloquea el cañón cuando más lo vais a necesitar.' }
        ]
    },
    {
        id: 'du-help', group: 'double', icon: 'DA_TwinGuardians', title: 'Refuerzos y aumentos',
        intro: 'Cómo ayudar a tu compañero durante el combate, y qué pasa con los aumentos.',
        blocks: [
            { p: '**Refuerzos**: si ganas tu combate al menos **3 segundos antes** que tu compañero, tus campeones vivos **saltan a su tablero** y le ayudan a ganar el suyo. Nunca llegan antes de los 11 primeros segundos del combate.' },
            { list: [
                'Llegan con la vida que les quedaba, sus objetos y sus bonificaciones.',
                'No cuentan para los rasgos del tablero de tu compañero, y su maná empieza de cero.',
                'Ayudan a ganar, pero no hacen daño extra al jugador rival.'
            ] },
            { p: '**Aumentos en Double Up**: cada uno elige **sus propios aumentos**, en las mismas rondas que en partida normal. Los aumentos que dicen «tu equipo» afectan a **tus campeones**, no a los de tu compañero. Lo que sí compartís es la vida, los objetos que intercambiéis con el cañón y la ayuda de los refuerzos.' },
            { tip: 'Si sabéis que uno de los dos gana muy rápido, ese debería poner su equipo **lo más fuerte posible al principio** para que sus refuerzos lleguen a tiempo a ayudar al otro.' }
        ]
    },
    {
        id: 'du-strategy', group: 'double', icon: 'DA_IonicSpark19_OurHeartsAligned', title: 'Estrategia en pareja',
        intro: 'Consejos para jugar como un equipo de verdad.',
        blocks: [
            { steps: [
                '**Antes de empezar**: elegid composiciones con **carries distintos** y que usen **objetos distintos** (una de daño de ataque y otra de poder de habilidad, por ejemplo). Así no os quitáis campeones y los objetos que os sobran le sirven al otro.',
                '**En 2-1**: mirad los componentes de los dos y decid qué le pasa cada uno al otro.',
                '**Fase 2**: decidid **quién lleva el ritmo**. El que gana más rápido gasta para seguir ganando; el otro ahorra y monta su composición con calma.',
                '**No refresquéis la tienda los dos a la vez**: si los dos os quedáis sin oro el mismo turno, no queda nada para la siguiente subida.',
                '**Con 1 de vida**: la próxima derrota os elimina, así que gastad todo el oro los dos.'
            ] },
            { tip: '**Hablad todo el rato**: «me falta un arco», «busco a Jinx», «voy a refrescar». En Double Up la comunicación vale tanto como saber jugar. Usad la tier list de **Double Up** de esta web, porque las composiciones que funcionan cambian respecto a la partida normal.' }
        ]
    },
    {
        id: 'sources', group: 'double', icon: 'DA_KnowledgeDownload', title: 'Fuentes',
        intro: 'De dónde sale esta guía, por si quieres aprender más.',
        blocks: [
            { list: [
                'Guía de inicio de MetaTFT (economía, objetos y errores típicos).',
                'Guías de economía y subida de nivel de Mobalytics y esports.gg.',
                'Reglas de Double Up de las notas de parche y la página de soporte de Riot, recopiladas por SenseOS y TFTSense.',
                'Probabilidades de la tienda y copias del Set 19, de SeeMeta.',
                'Para seguir aprendiendo, los directos de creadores como **Frodan** están muy recomendados para principiantes.'
            ] },
            { stat: true, p: 'Los porcentajes de victoria con 3 y 4 estrellas salen de partidas de EUW recogidas por esta web (diciembre de 2026).' },
            { warn: 'Riot cambia los números en cada parche. Si algo de esta guía no coincide con el juego, manda el juego.' }
        ]
    }
]
