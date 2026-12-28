<p align="center">
  <img src="docs/img/en/banner.svg" alt="TFT Meta" width="560" />
</p>

<p align="center">
  <a href="README.md"><img src="https://img.shields.io/badge/Espa%C3%B1ol-252d3f?style=for-the-badge" alt="Español" /></a>
  <a href="README.en.md"><img src="https://img.shields.io/badge/English-e4b44c?style=for-the-badge" alt="English" /></a>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/TFT-Set%2019-e4b44c?style=flat-square&labelColor=141925" alt="TFT Set 19" />
  <img src="https://img.shields.io/badge/Node-24%2B-1eb07a?style=flat-square&labelColor=141925&logo=nodedotjs&logoColor=white" alt="Node 24 or later" />
  <img src="https://img.shields.io/badge/React-19-2d8ee0?style=flat-square&labelColor=141925&logo=react&logoColor=white" alt="React 19" />
  <img src="https://img.shields.io/badge/Vite-8-c346e0?style=flat-square&labelColor=141925&logo=vite&logoColor=white" alt="Vite 8" />
  <img src="https://img.shields.io/badge/project-portfolio-ff6b6b?style=flat-square&labelColor=141925" alt="Portfolio project" />
</p>

A local Teamfight Tactics website with a tier list of comps, items, augments and emblems. It is built from real games by **Diamond II and above** players on EUW, downloaded with Riot's official API, and runs entirely on your computer.

<p align="center">
  <b><a href="https://lauraenjuto.github.io/tft-meta/">▶ See the demo</a></b><br />
  <sub>With made-up statistics, without the player search or the board editor.</sub>
</p>

<p align="center">
  <img src="docs/img/en/tier-list.webp" alt="Solo Q comp tier list" width="900" />
</p>

## ✨ Features

- 🏆 **Tier list** for Solo Q and Double Up, with trends: what is improving, what is getting worse and what is becoming popular
- 🗺️ **Example stage plans** for several comps: early, mid, final team and level 9
- ✏️ **Editor mode** to place the champions on the board your way
- 🎒 **What to play?** Pick your items or emblems and see which comps make the most of them
- 🧩 **Team builder** with active traits and a code to paste into the game
- 📊 **Detail pages** for champions, items, augments and traits
- 🔎 **Player search** for EUW, with their latest games
- 🎓 **Learn to play**, a step-by-step guide for beginners
- 🌍 In Spanish and English, on phones too

## 📸 Screenshots

### Stage plan

Open a comp to see what to play at each point of the game and where to place it.

<p align="center">
  <img src="docs/img/en/comp.webp" alt="An open comp with its early, mid, final team and level 9 plan" width="900" />
</p>

### Editor mode and mobile

<table>
  <tr>
    <td width="68%"><img src="docs/img/en/editor.webp" alt="Board in editor mode" /></td>
    <td width="32%"><img src="docs/img/en/mobile.webp" alt="The website on a phone" /></td>
  </tr>
  <tr>
    <td align="center">Drag the champions and it saves by itself</td>
    <td align="center">The same board on a phone</td>
  </tr>
</table>

<details>
<summary><b>More screenshots</b></summary>

<br />

**What to play with these items?**

<img src="docs/img/en/opener.webp" alt="Item assistant" width="900" />

**Champion page**

<img src="docs/img/en/champion.webp" alt="Vayne's page" width="900" />

**Items and recipes**

<img src="docs/img/en/items.webp" alt="Item recipe table" width="900" />

</details>

## 🚀 Getting started

You need **Node 24 or later** and a key from [developer.riotgames.com](https://developer.riotgames.com).

**1.** Install the dependencies and create your `.env`:

```powershell
npm install
Copy-Item .env.example .env
```

**2.** Paste your key into `RIOT_API_KEY`, inside `.env`.

**3.** Download games and generate the data (takes about 45 minutes):

```powershell
npm run update
```

**4.** Open the website at http://localhost:5173:

```powershell
npm run dev
```

From then on, just double-click `start-web.cmd`.

> [!TIP]
> The development key expires every 24 hours. A *Personal API Key* does not expire, and you can request one on the same site.

## 🛠️ Commands

| Command | What it does |
|---|---|
| `npm run dev` | Starts the website |
| `npm run update` | Collects games and regenerates all the data |
| `npm run update -- --minutes 90` | The same, collecting for 90 minutes |
| `npm run analyze` | Recalculates the comps from the games already stored |
| `npm run patch -- 19.2` | Names the current patch |
| `npm run schedule -- --install` | Updates the data every 3 hours in the background |
| `npm run demo` | Builds the public demo with made-up statistics |
| `npm run test:analysis` | Tests the analysis |
| `npm run test:collector` | Tests the collector |

## 🧠 How it works

```mermaid
flowchart LR
    riot["Riot API"] --> collector["collector/"]
    collector --> db[("data/tft.db")]
    db --> analysis["analysis/"]
    plans["data/plans.json"] --> analysis
    analysis --> json["Website JSON"]
    json --> web["web/"]
    editor["Editor mode"] <--> web
```

| Folder | Contents |
|---|---|
| `collector/` | Downloads games, icons and texts, and serves the website locally |
| `analysis/` | Groups boards into comps and works out tiers, trends and plans |
| `web/` | The website, made with React and Vite |
| `data/` | Database, patches, plans and saved positions |

## 📚 Full guide

All the details are in **[docs/guia.md](docs/guia.md)** (in Spanish): how tiers are calculated, where each piece of data comes from, editor mode, automatic updates and what to do with each new patch.

## ℹ️ About

A personal, free and non-profit portfolio project. The games come from Riot's official API. The stage plans are examples based on public guides from [Mobalytics](https://mobalytics.gg/tft/team-comps) and [TFTactics](https://tftactics.gg/tierlist/team-comps/). Game images, names and texts belong to Riot Games; apart from the icon and the screenshots, the images are not in the code: they are downloaded when the data is generated, and the published demo includes them.

<sub>TFT Meta was created under Riot Games' "Legal Jibber Jabber" policy using assets owned by Riot Games. Riot Games does not endorse or sponsor this project. TFT Meta isn't endorsed by Riot Games and doesn't reflect the views or opinions of Riot Games or anyone officially involved in producing or managing Riot Games properties. Riot Games, and all associated properties are trademarks or registered trademarks of Riot Games, Inc.</sub>
