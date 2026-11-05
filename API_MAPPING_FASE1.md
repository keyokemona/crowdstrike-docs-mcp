# Mapeamento de APIs e Tópicos — CrowdStrike Falcon Documentation (Fase 1)

Documento gerado a partir da inspeção real via `chrome-devtools-mcp` após autenticação SSO em `https://docs.crowdstrike.com`.

---

## 1. Autenticação e Sessão

### 1.1. Verificação de Sessão Ativa
- **Endpoint:** `GET https://docs.crowdstrike.com/internal/api/webapp/authentication/session`
- **Headers Obrigatórios:**
  - `Cookie`: String contendo os cookies da sessão (`FT_SESSION`, `INGRESSCOOKIE`, `AWSALB`, `AWSALBCORS`, `_hc`, `AKA_A2`, `FT_LOCALES`, `FT_THEME`)
  - `ft-calling-app`: `ft/turnkey-portal`
  - `Accept`: `application/json`
- **Resposta Autenticada (`200 OK`):**
  ```json
  {
    "sessionAuthenticated": true,
    "session": {
      "trackingId": "97a48840-8955-418d-bba1-3bbd205b2c51",
      "userProfile": {
        "id": "15f1157e-b018-4974-a58e-0ae7cde84716",
        "displayName": "Lucas Rizzardi",
        "emailAddress": "lucas.rizzardi.ext@defcon1.com.br",
        "complete": true
      },
      "userTags": ["us-1"],
      "realmName": "us-1",
      "realmType": "SAML2",
      "otpValidated": true
    }
  }
  ```
- **Resposta Não Autenticada / Expirada (`200 OK`):**
  ```json
  {
    "sessionAuthenticated": false,
    "message": "No authenticated session"
  }
  ```

---

## 2. Busca de Documentação (`clustered-search`)

- **Endpoint:** `POST https://docs.crowdstrike.com/api/khub/clustered-search`
- **Headers Obrigatórios:**
  - `Cookie`: Cookies de sessão
  - `Content-Type`: `application/json`
  - `ft-calling-app`: `ft/turnkey-portal`
- **Payload de Requisição (JSON):**
  ```json
  {
    "query": "sensor update policy",
    "clusterSortCriterions": [],
    "metadataFilters": [
      {
        "key": "category",
        "valueFilter": {
          "values": ["Sensor Deployment and Maintenance"],
          "negative": false
        }
      }
    ],
    "facets": [
      { "id": "ft:sourceName" },
      { "id": "category" },
      { "id": "deliverable_type" }
    ],
    "sort": [],
    "paging": {
      "perPage": 20,
      "page": 1
    },
    "contentLocale": "en-US",
    "otherQueryParams": {
      "q": "sensor update policy"
    },
    "virtualField": "EVERYWHERE",
    "scope": "DEFAULT",
    "sortId": "relevance"
  }
  ```
  > **Caso Especial (`Sensor Events Search`):**
  > Na página `/p/sensorevents`, o portal utiliza o filtro `{"key": "ft:sourceId", "valueFilter": {"values": ["sensorevents"], "negative": false}}` ou o filtro de categoria `"Sensor Events"` (e subcategorias `Sensor Events|Windows`, `Sensor Events|Linux`, `Sensor Events|Mac`, `Sensor Events|Kubernetes`, `Sensor Events|Falcon Container`, `Sensor Events|Android`, `Sensor Events|iOS`, `Sensor Events|Chrome OS`, `Sensor Events|Forensics`, `Sensor Events|Public Cloud`, `Sensor Events|Vmcluster`).
- **Estrutura da Resposta (`200 OK`):**
  - `paging`: `{ currentPage, isLastPage, totalResultsCount, totalClustersCount }`
  - `facets`: Lista de facetas (`ft:sourceName`, `category`, `deliverable_type`) com contadores `totalResultsCount`.
  - `results`: Array de clusters `{ entries: [ { type: "TOPIC" | "MAP", topic?: { mapId, contentId, tocId, title, htmlTitle, mapTitle, breadcrumb, htmlExcerpt, metadata, readerUrl, contentUrl, topicUrl }, map?: { mapId, title, readerUrl, mapUrl, metadata } } ] }`.

---

## 3. Resolução de Pretty URLs (`/r/en-US/...`)

- **Endpoint:** `POST https://docs.crowdstrike.com/internal/api/webapp/pretty-url/reader`
- **Headers:** `Content-Type: application/json`, `ft-calling-app: ft/turnkey-portal`, `Cookie`
- **Payload:**
  ```json
  {
    "prettyUrl": "en-US/iopiipqy/ea9b123c",
    "forcedTocId": null
  }
  ```
- **Resposta (`200 OK`):**
  ```json
  {
    "documentId": "Gv~_NgQZ~gQ3NYN4EdJfQw",
    "tocId": "BG6qtMgIeJDxlfjZtjCP9g"
  }
  ```

---

## 4. Metadados do Mapa, Árvore de Navegação (TOC) e Conteúdo de Artigo

### 4.1. Metadados de um Mapa (Livro/Módulo)
- **Endpoint:** `GET https://docs.crowdstrike.com/api/khub/maps/{mapId}`
- **Retorno:** `{ id, title, originId, readerUrl, prettyUrl, lastEdition, lastPublication, fingerprint, metadata }`

### 4.2. Árvore de Navegação (TOC Paginado do Mapa)
- **Endpoint:** `GET https://docs.crowdstrike.com/api/khub/maps/{mapId}/pages`
- **Retorno:**
  ```json
  {
    "configuration": { "splitCurrentPageToc": true },
    "paginatedToc": [
      {
        "tocId": "BG6qtMgIeJDxlfjZtjCP9g",
        "contentId": "u0xf~9vLO6xrtfQeycCRtw",
        "title": "Sensor Deployment and Maintenance",
        "prettyUrl": "/r/en-US/iopiipqy/ea9b123c",
        "pageToc": [...],
        "children": [...]
      }
    ]
  }
  ```
  > Nota: Cada nó da árvore possui `tocId`, `contentId`, `title`, `prettyUrl`, `pageToc` (sub-tópicos dentro da página) e `children` (páginas filhas). Isso também permite converter qualquer `tocId` em `contentId`!

### 4.3. Metadados de um Tópico (Artigo)
- **Endpoint:** `GET https://docs.crowdstrike.com/api/khub/maps/{mapId}/topics/{contentId}`
- **Retorno:** `{ id, title, contentApiEndpoint, metadata }`

### 4.4. Conteúdo HTML do Tópico (Artigo)
- **Endpoint:** `GET https://docs.crowdstrike.com/api/khub/maps/{mapId}/topics/{contentId}/content?target=DESIGNED_READER`
- **Retorno (`text/html`):** HTML limpo da documentação DITA/FTML (`<div class="content-locale-en-US">...</div>`), pronto para conversão em Markdown via Turndown/Cheerio.

---

## 5. Catálogo Oficial dos 30 Tópicos Mapeados

| # | Tópico Oficial | Categoria no Filtro (`category`) | URL no Portal | `mapId` (`documentId`) | `tocId` Raiz |
| :- | :--- | :--- | :--- | :--- | :--- |
| 1 | **AI Detection and Response** | `AI Detection and Response` | `/r/en-US/o2z8jo6g/tc51dwv6` | `Xx8JnPGx20_cGYDvrzXwrg` | `84F49HBTuMoHHrPBsflAow` |
| 2 | **Audit Logs** | `Audit Logs` | `/r/en-US/dpxel4ag/rc5d49f4` | `GGocVIYqrx8PLG1RrWTwag` | `9oXTLg75lvApNgU2BMMDpg` |
| 3 | **Browser Security** | `Browser Security` | `/r/en-US/qb136657/b8220fc1` | `ZBWU~7yGbnwGzVD9gq~r~Q` | `I0_ETsc8AAjJjH630jp_gw` |
| 4 | **Charlotte AI** | `Charlotte AI` | `/r/en-US/eg6zojeq/re8b1758` | `6wQ9tDRW2o~fMguKO31JeA` | `5UCBaIb_pihUrIm_OX_cIQ` |
| 5 | **Cloud Security** | `Cloud Security` | `/r/en-US/qg0ygdwl/f344b152` | `LdAnjkN_aOofMZcdGAssGA` | `YEIr8rSl7zBLTZjVYwk3lg` |
| 6 | **Counter Adversary Operations** | `Counter Adversary Operations` | `/r/en-US/qrehqxd0/a70ee714` | `gceFO7kQP6jG1bNzXYVJEQ` | `ERlow6tsF3MAReL1i6c95Q` |
| 7 | **CrowdStrike APIs** | `CrowdStrike APIs` | `/r/en-US/kgsgkjd3/a3a706a8` | `_WqCywwxJjjdQEp_qv6cKA` | `dj0N73P4MjMomBfN1FsRvg` |
| 8 | **CrowdStrike Store** | `CrowdStrike Store` | `/r/en-US/wlmfpr5u/bd97f40e` | `otWPFLjRfAPMcO9dgJ4NKw` | `wpaqoEj_2~zBWyhnd0lrLw` |
| 9 | **Data Security** | `Data Security` | `/r/en-US/lakxx6t3/t40e47c7` | `07dVgvEPE73ubM9NsKZk0w` | `GiqhYhNcuCnyBYoD1ghWeQ` |
| 10 | **Endpoint Security** | `Endpoint Security` | `/r/en-US/a5kj6wfu/b67b4178` | `uiLMUJurLhUHopUybEWnNg` | `lKaGKl42_1oNDjVBO5I2Ow` |
| 11 | **Event Investigation** | `Event Investigation` | `/r/en-US/g6p281ck/feb7faf0` | `Zl9TYGuHuubLOOdDUlZHGw` | `uyUA2G1gBh_zow719y5iig` |
| 12 | **Exposure Management** | `Exposure Management` | `/r/en-US/i4u1hqxn/e283f9ff` | `8VYg~mtFVilSjNIFgP3W4A` | `jc5GhzZyYdcu~w_aogoj4Q` |
| 13 | **Falcon Guardian** | `Falcon Guardian` | `/r/en-US/r1cmrovt/dt55byd3` | `ksEZY5jfD29eoK2NK_d0RA` | `u2mPL~JIUOfhHQoNKWSQ1A` |
| 14 | **Falcon Main View** | `Falcon Main View` | `/r/en-US/und76dxq/b7568919` | `URfMR0ogyp4jKrpvwE84Mw` | `bbHhs4APlN5EiVnHarEAYg` |
| 15 | **Falcon Management** | `Falcon Management` | `/r/en-US/g6auvcg3/c69bb5ae` | `bx1MEGOQUB4W_qt3OkKa_g` | `PM2WvQafwPpMi7B3q~TQ3A` |
| 16 | **Falcon Onum** | `Falcon Onum` | `/r/en-US/xde18b1a/f4ac0a54` | `6nJLqxJaUFkyV74x52lRnw` | `l_WbUMPX6lzE4IQcHOymOQ` |
| 17 | **Falcon Shield** | `Falcon Shield` | `/r/en-US/nqs0pemj/s8c80182` | `XYrv5OqVaD4mAPhipq4Tfg` | `weKkq0DcF4boamAipLSdyA` |
| 18 | **File Integrity Monitoring** | `File Integrity Monitoring` | `/r/en-US/k3gns6cx/ba80a4e2` | `sSS6TXjL26g2_vMIitFMVg` | `i_vowtx5it3jAlbSlkCtwg` |
| 19 | **Foundry** | `Foundry` | `/r/en-US/er9g8gmh/c3d64B8e` | `h6TxNwrr0HjC4XiOcveGMw` | `a73pc9WNx7vr5edwJbLsBw` |
| 20 | **Fusion SOAR** | `Fusion SOAR` | `/r/en-US/edd8jdz1/adcf5da1` | `CqUyrMZvmUWcIjjMvnQW_Q` | `yheyut9~LQmDo~p2B3_J8A` |
| 21 | **Identity Protection and MFA** | `Identity Protection and MFA` | `/r/en-US/fd1lr0bn/e3f236ca` | `ENRGflenPi1ijHBcHdmAmw` | `VbLMWdxUJKci1Av8gVz~sg` |
| 22 | **IT Automation** | `IT Automation` | `/r/en-US/j72k1vl3/sd613f64` | `GgvABLuHlD3aeIeMQUj6qw` | `0fHlMfV1tkDU4lSkatJTdg` |
| 23 | **Managed Detection and Response** | `Managed Detection and Response` | `/r/en-US/jz3ma9zh/a44faaf2` | `1vREeBWZ6FFH7kjuqG7f~w` | `iYgPKNSG~JRqn7YhQGKNKg` |
| 24 | **New Falcon console experience** | `New Experience` | `/p/kestrel` | `SnlzrmsXHeAL6Ds9mqTjIg` | `mmehk30M~QtgXY1IOlcUXg` (contentId) |
| 25 | **Next-Gen SIEM** | `Next-Gen SIEM` | `/r/en-US/h5t5b4uo/f090d800` | `VNv0ltPNYPCFvCnJED6b7g` | `ZN47U8m0HwV6gXVCeC~IDA` |
| 26 | **Third-Party Integrations** | `Third-Party Integrations` | `/r/en-US/pgeetitb/qgcj3e1p` | `KawajsUgcAyPYxW~C8lFRA` | `E6RRqLrf2G6sEl2JdJKs8w` |
| 27 | **Sensor Deployment and Maintenance** | `Sensor Deployment and Maintenance` | `/r/en-US/iopiipqy/ea9b123c` | `Gv~_NgQZ~gQ3NYN4EdJfQw` | `BG6qtMgIeJDxlfjZtjCP9g` |
| 28 | **Sensor Events Search** | `Sensor Events` | `/p/sensorevents` | `Jeze7JUn62lmxPrAKGhmOQ` | `FjwPocpCTWCoQ5RdJgc8Qw` (contentId) |
| 29 | **Tools and Reference** | `Tools and Reference` | `/r/en-US/pclqa2q2/e16cb570` | `XTrNgQ69BOlvfhqJQXww5Q` | `s~bMgUJMeHeu_WgbdYiaSw` |
| 30 | **XIoT Security** | `XIoT Security` | `/r/en-US/ubui07e5/b5b2a3e4` | `qC16AlYzMtMnROA5Sdluyw` | `DimQzQaqtcf_qhIQ73d6Wg` |

> **Nota Adicional de Categorias/Fontes:**
> Além das 30 categorias principais, o índice de busca também inclui a categoria/fonte `CrowdStrike Query Language` (2.953 artigos, mapa `/r/en-US/759ddfcb7c65112168f4f728747067f1.map`), que é essencial para consultas de `Event Investigation` e `Next-Gen SIEM`.
