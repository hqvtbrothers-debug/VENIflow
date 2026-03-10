# PROJECT ARCHITECTURE BRAIN MAP (v1)

## Logistics Operations Intelligence Platform

Version: 1.0
Date: March 2026
Purpose: Define the brain-level architecture of the project, including strict separation between the private local deployment and the SaaS deployment.

---

# PART 1 — CZECH VERSION

# 1. KLÍČOVÉ ARCHITEKTONICKÉ PRAVIDLO

Projekt má dvě samostatné produktové větve:

## 1. PrivatApp

Privátní lokální / hybridní instalace pro konkrétní firmu.

## 2. SaasApp

Cloudová SaaS platforma pro více zákazníků.

Tyto dvě větve mají:

- stejnou myšlenku
- velmi podobnou logiku
- co nejvíce společných principů návrhu

Ale po nasazení jsou:

- naprosto oddělené
- nezávislé
- datově izolované
- provozně oddělené

Nejde o jednu sdílenou aplikaci s jednou databází.

Nejde ani o jednu nasazenou instanci, která by obsluhovala zároveň privátní firmu i SaaS zákazníky.

Po nasazení musí být PrivatApp a SaasApp brány jako dvě samostatné aplikace.

---

# 2. HLAVNÍ PRINCIP ODDĚLENÍ

## PrivatApp

Běží pro konkrétní firmu na jejím vlastním prostředí.

Typicky:

- vlastní server
- vlastní databáze
- vlastní backend služby
- vlastní dokumentové úložiště
- vlastní integrační napojení
- vlastní provozní data

## SaasApp

Běží jako samostatná cloudová platforma.

Typicky:

- vlastní cloud infrastruktura
- vlastní databázová vrstva
- vlastní backend služby
- vlastní dokumentové úložiště
- vlastní tenant management
- vlastní zákaznická data

Mezi PrivatApp a SaasApp nesmí docházet ke sdílení provozních databází.

Mezi PrivatApp a SaasApp nesmí docházet ke smíchání zákaznických dat.

Mezi PrivatApp a SaasApp nesmí docházet ke sdílení backend runtime vrstvy tak, aby jedna větev mohla ovlivnit data druhé.

---

# 3. CO MŮŽE BÝT SPOLEČNÉ

Cílem vývoje je vytvořit co nejvíce společného na úrovni návrhu a kódu.

Sdílené mohou být například:

- architektonické principy
- datové modely
- názvy modulů
- business logika
- API kontrakty
- validační pravidla
- AI workflow logika
- OCR pipeline návrh
- frontend komponenty
- interní standardy

Tedy:

společný design ano
společná produktová filozofie ano
společné části kódu ano

Ale:

společná provozní data ne
společná produkční databáze ne
společný backend runtime pro obě větve ne

---

# 4. CO MUSÍ BÝT ODDĚLENÉ

Musí být oddělené minimálně tyto vrstvy:

## Databáze

PrivatApp databáze je samostatná.
SaasApp databáze je samostatná.

## Backend služby

PrivatApp backend běží jako vlastní nasazení.
SaasApp backend běží jako vlastní nasazení.

## Dokumentové úložiště

CMR, přílohy, exporty, logy a archivy musí být oddělené.

## Integrace

Každá větev může mít jiné integrace nebo jiné přístupové údaje.

## Monitoring a logy

Provozní logy musí být oddělené.

## Autentizace a správa uživatelů

PrivatApp má vlastní uživatele a role.
SaasApp má vlastní uživatele, tenanty a správu přístupů.

---

# 5. DOPORUČENÝ PRODUKTOVÝ MODEL

Projekt se má řídit modelem:

## Shared Core + Separate Deployments

To znamená:

Jedno společné jádro návrhu.

Nad ním dvě samostatné aplikační větve:

- PrivatApp
- SaasApp

Prakticky:

### Shared Core

Obsahuje:

- doménové modely
- workflow logiku
- event model
- AI orchestration pravidla
- OCR processing logiku
- validační vrstvu
- reportovací logiku

### PrivatApp Layer

Obsahuje:

- lokální deployment konfiguraci
- lokální integrace
- lokální databázi
- lokální storage
- případné napojení na externí AI notebook

### SaasApp Layer

Obsahuje:

- cloud deployment konfiguraci
- tenant management
- SaaS billing logiku
- cloud storage
- oddělenou databázovou architekturu

---

# 6. LOGICKÁ MAPA ARCHITEKTURY

## Vývojová úroveň

Shared Product Vision
↓
Shared Domain Model
↓
Shared Business Logic
↓
Shared Module Design
↓
Two Deployment Branches

---

## Nasazovací úroveň

### Branch 1

PrivatApp
↓
PrivatApp Backend
↓
PrivatApp Database
↓
PrivatApp Document Storage
↓
PrivatApp Integrations

### Branch 2

SaasApp
↓
SaasApp Backend
↓
SaasApp Database
↓
SaasApp Document Storage
↓
SaasApp Integrations

---

# 7. BRAIN MAP TOKU DAT

## PrivatApp tok dat

Email / Řidič / Dispečer
↓
PrivatApp API
↓
PrivatApp Core Services
↓
PrivatApp Event Layer
↓
PrivatApp Database + Storage
↓
PrivatApp Analytics

## SaasApp tok dat

Tenant User / Driver / Dispatcher
↓
SaasApp API
↓
SaasApp Core Services
↓
SaasApp Event Layer
↓
SaasApp Database + Storage
↓
SaasApp Analytics

Tyto toky se nesmí křížit.

---

# 8. AI VRSTVA

AI logika může být koncepčně totožná v obou větvích.

Například:

- parsování objednávek
- interpretace zpráv řidičů
- OCR dokumentů
- provozní sumarizace

Ale každá větev pracuje jen nad vlastními daty.

PrivatApp AI nesmí číst data SaasApp.
SaasApp AI nesmí číst data PrivatApp.

---

# 9. HLAVNÍ BEZPEČNOSTNÍ PRAVIDLO

Nejdůležitější pravidlo projektu:

## Žádné míchání dat mezi PrivatApp a SaasApp.

To znamená:

- žádná sdílená produkční databáze
- žádné sdílené tabulky s daty zákazníků mezi větvemi
- žádné společné document storage pro ostrý provoz
- žádný backend, který by v jedné instanci obsluhoval zároveň privátní větev i SaaS větev bez tvrdého oddělení

---

# 10. DOPORUČENÍ PRO DALŠÍ DOKUMENTY

Od této chvíle mají všechny další dokumenty používat tyto názvy:

- PrivatApp = local / private / hybrid deployment
- SaasApp = cloud SaaS deployment

A musí vždy výslovně uvádět:

- co je shared core
- co je oddělené per deployment
- kde je databázová hranice
- kde je backend hranice
- kde je storage hranice

---

# PART 2 — ENGLISH VERSION

# 1. CORE ARCHITECTURAL RULE

The project has two separate product branches:

## PrivatApp

Private local / hybrid deployment for a specific company.

## SaasApp

Cloud SaaS platform for multiple customers.

Both branches share the same core idea and should reuse as much design and code as practical.

However, after deployment they must be completely separated.

They are:

- operationally independent
- database-isolated
- backend-isolated
- storage-isolated

---

# 2. WHAT IS SHARED

Shared elements may include:

- product vision
- domain models
- business logic
- API contracts
- validation rules
- AI workflow logic
- frontend components

---

# 3. WHAT MUST BE SEPARATE

The following must remain separate:

- production databases
- backend deployments
- document storage
- integrations
- monitoring and logs
- authentication and user management

---

# 4. RECOMMENDED MODEL

Shared Core + Separate Deployments

Shared Core
↓
PrivatApp deployment

Shared Core
↓
SaasApp deployment

---

# 5. DATA BOUNDARY RULE

No operational data mixing between PrivatApp and SaasApp.

PrivatApp only processes PrivatApp data.
SaasApp only processes SaasApp data.

---

# 6. AI BOUNDARY RULE

AI workflows may be conceptually identical in both branches, but each branch only works on its own data context.

---

END OF PROJECT ARCHITECTURE BRAIN MAP

