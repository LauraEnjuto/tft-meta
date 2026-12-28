<p align="center">
  <img src="docs/img/banner.svg" alt="TFT Meta" width="560" />
</p>

<p align="center">
  <a href="README.md"><img src="https://img.shields.io/badge/Espa%C3%B1ol-e4b44c?style=for-the-badge" alt="Español" /></a>
  <a href="README.en.md"><img src="https://img.shields.io/badge/English-252d3f?style=for-the-badge" alt="English" /></a>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/TFT-Set%2019-e4b44c?style=flat-square&labelColor=141925" alt="TFT Set 19" />
  <img src="https://img.shields.io/badge/Node-24%2B-1eb07a?style=flat-square&labelColor=141925&logo=nodedotjs&logoColor=white" alt="Node 24 o superior" />
  <img src="https://img.shields.io/badge/React-19-2d8ee0?style=flat-square&labelColor=141925&logo=react&logoColor=white" alt="React 19" />
  <img src="https://img.shields.io/badge/Vite-8-c346e0?style=flat-square&labelColor=141925&logo=vite&logoColor=white" alt="Vite 8" />
  <img src="https://img.shields.io/badge/uso-portafolio-ff6b6b?style=flat-square&labelColor=141925" alt="Proyecto de portafolio" />
</p>

Web local de Teamfight Tactics con tier list de composiciones, objetos, aumentos y emblemas. Se calcula con partidas reales de jugadores de **Diamante II o más** en EUW, descargadas con la API oficial de Riot, y funciona entera en tu ordenador.

<p align="center">
  <b><a href="https://lauraenjuto.github.io/tft-meta/">▶ Ver la demo</a></b><br />
  <sub>Con estadísticas inventadas, sin buscador de jugadores ni modo editor.</sub>
</p>

<p align="center">
  <img src="docs/img/tier-list.webp" alt="Tier list de composiciones de Solo Q" width="900" />
</p>

## ✨ Qué tiene

- 🏆 **Tier list** de Solo Q y Double Up, con tendencias: qué mejora, qué empeora y qué se pone de moda
- 🗺️ **Plan por fases** de ejemplo en varias compos: early, mid, equipo final y nivel 9
- ✏️ **Modo editor** para colocar los campeones en el tablero a tu gusto
- 🎒 **¿Qué juego?** Marca tus objetos o emblemas y te dice qué compos los aprovechan
- 🧩 **Team builder** con rasgos activos y código para pegar en el juego
- 📊 **Fichas** de campeones, objetos, aumentos y rasgos
- 🔎 **Buscador de jugadores** de EUW con sus últimas partidas
- 🎓 **Aprende a jugar**, una guía paso a paso para empezar
- 🌍 En español e inglés, también en el móvil

## 📸 Capturas

### Plan por fases

Al abrir una compo ves qué jugar en cada momento de la partida y dónde colocarlo.

<p align="center">
  <img src="docs/img/comp.webp" alt="Composición abierta con su plan de early, mid, equipo final y nivel 9" width="900" />
</p>

### Modo editor y móvil

<table>
  <tr>
    <td width="68%"><img src="docs/img/editor.webp" alt="Tablero en modo editor" /></td>
    <td width="32%"><img src="docs/img/mobile.webp" alt="La web en el móvil" /></td>
  </tr>
  <tr>
    <td align="center">Arrastra los campeones y se guarda solo</td>
    <td align="center">El mismo tablero en el móvil</td>
  </tr>
</table>

<details>
<summary><b>Ver más capturas</b></summary>

<br />

**¿Qué juego con estos objetos?**

<img src="docs/img/opener.webp" alt="Asistente de objetos" width="900" />

**Ficha de campeón**

<img src="docs/img/champion.webp" alt="Ficha de Vayne" width="900" />

**Objetos y recetas**

<img src="docs/img/items.webp" alt="Tabla de recetas de objetos" width="900" />

</details>

## 🚀 Primeros pasos

Necesitas **Node 24 o superior** y una clave de [developer.riotgames.com](https://developer.riotgames.com).

**1.** Instala las dependencias y crea tu `.env`:

```powershell
npm install
Copy-Item .env.example .env
```

**2.** Pega tu clave en `RIOT_API_KEY`, dentro de `.env`.

**3.** Descarga partidas y genera los datos (tarda unos 45 minutos):

```powershell
npm run update
```

**4.** Abre la web en http://localhost:5173:

```powershell
npm run dev
```

A partir de entonces basta con hacer doble clic en `start-web.cmd`.

> [!TIP]
> La clave de desarrollo caduca cada 24 horas. Una *Personal API Key* no caduca y se pide en la misma página.

## 🛠️ Comandos

| Comando | Qué hace |
|---|---|
| `npm run dev` | Arranca la web |
| `npm run update` | Recoge partidas y regenera todos los datos |
| `npm run update -- --minutes 90` | Lo mismo, recogiendo durante 90 minutos |
| `npm run analyze` | Recalcula las compos con las partidas que ya hay |
| `npm run patch -- 19.2` | Pone nombre al parche actual |
| `npm run schedule -- --install` | Actualiza los datos cada 3 horas en segundo plano |
| `npm run demo` | Genera la demo pública con estadísticas inventadas |
| `npm run test:analysis` | Prueba el análisis |
| `npm run test:collector` | Prueba el recolector |

## 🧠 Cómo funciona

```mermaid
flowchart LR
    riot["API de Riot"] --> collector["collector/"]
    collector --> db[("data/tft.db")]
    db --> analysis["analysis/"]
    plans["data/plans.json"] --> analysis
    analysis --> json["JSON de la web"]
    json --> web["web/"]
    editor["Modo editor"] <--> web
```

| Carpeta | Contenido |
|---|---|
| `collector/` | Descarga partidas, iconos y textos, y atiende a la web en local |
| `analysis/` | Agrupa los tableros en compos y calcula tiers, tendencias y planes |
| `web/` | La página, hecha con React y Vite |
| `data/` | Base de datos, parches, planes y posiciones guardadas |

## 📚 Guía completa

Todo el detalle está en **[docs/guia.md](docs/guia.md)**: cómo se calculan los tiers, de dónde sale cada dato, el modo editor, la actualización automática y qué hacer con cada parche nuevo.

## ℹ️ Sobre el proyecto

Proyecto personal de portafolio, gratuito y sin ánimo de lucro. Las partidas salen de la API oficial de Riot. Los planes por fases son ejemplos basados en guías públicas de [Mobalytics](https://mobalytics.gg/tft/team-comps) y [TFTactics](https://tftactics.gg/tierlist/team-comps/). Las imágenes, los nombres y los textos del juego son de Riot Games. Salvo el icono y las capturas, las imágenes no están en el código: se descargan al generar los datos, y la demo publicada las incluye.

<sub>TFT Meta was created under Riot Games' "Legal Jibber Jabber" policy using assets owned by Riot Games. Riot Games does not endorse or sponsor this project. TFT Meta isn't endorsed by Riot Games and doesn't reflect the views or opinions of Riot Games or anyone officially involved in producing or managing Riot Games properties. Riot Games, and all associated properties are trademarks or registered trademarks of Riot Games, Inc.</sub>
