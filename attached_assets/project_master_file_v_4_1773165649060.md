# PROJECT MASTER FILE (v4)

## Logistics Operations Intelligence Platform

Version: 4.0
Status: Updated Master Specification
Date: March 2026

---

# PART 1 — CZECH VERSION

## 1. ÚČEL PROJEKTU

Cílem projektu je vytvořit inteligentní operační platformu pro dopravní firmy, která automatizuje provozní procesy a centralizuje data.

Platforma propojuje:

- správu objednávek
- komunikaci dispečer–řidič
- správu dokumentů (CMR)
- správu vozidel a návěsů
- monitoring spotřeby paliva
- plánování servisu
- provozní analytiku

Systém funguje jako digitální operační mozek dopravní firmy.

---

## 2. PROBLÉM V DOPRAVĚ

Dopravní firmy typicky používají roztříštěné nástroje:

email
telefon
WhatsApp
GPS systémy
účetní software
Excel tabulky

Tyto systémy nejsou propojené.

Důsledky:

ruční přepisování objednávek
ztráta času dispečerů
zpomalená fakturace
špatná kontrola nad provozem
ztráty způsobené chybami

Projekt řeší problém centralizací dat a automatizací.

---

## 3. PILOTNÍ ZÁKAZNÍK

Pilotní dopravní firma:

15 vlastních kamionů
5 externích kamionů

Pilot slouží jako:

testovací prostředí
vývojový partner
referenční zákazník

---

## 4. INFRASTRUKTURA

### Lokální server

Beelink GTi15 Ultra

Intel Core Ultra 9
96 GB RAM
2 TB NVMe

Server zajišťuje:

databázi
backend služby
dispečerský dashboard
komunikaci s řidiči
analytiku

---

### Archivní disk

WD Purple 4TB

Použití:

archiv CMR
logy systému
zálohy databáze
archiv emailových příloh

---

### AI výpočetní uzel

Notebook Lenovo LOQ

Použití:

OCR dokumentů
parsování objednávek
interpretace zpráv řidičů
analýzy

---

## 5. ARCHITEKTURA

Modulární systém:

Order Service
Driver Communication
Document Processing
Fleet Management
Trailer Management
Fuel Monitoring
Maintenance
Analytics

---

## 6. HLAVNÍ WORKFLOW

Objednávka

email → AI parsování → vytvoření zakázky

Komunikace

zpráva řidiče → AI interpretace → reakce systému

Dokumenty

CMR foto → OCR → validace → archiv

---

## 7. MVP

První verze obsahuje:

automatické načítání objednávek
komunikaci s řidiči
upload dokumentů
základní dashboard

---

## 8. ROZŠÍŘENÍ SYSTÉMU

Plánované moduly:

sledování kamionů
hlídání STK
servisní intervaly
hlídání vybavení návěsů
hlídání spotřeby paliva
kontrola krádeží nafty

---

## 9. DEPLOYMENT MODELY

Systém bude existovat ve dvou verzích:

1. LOCAL HYBRID

instalace u dopravní firmy
server běží lokálně
AI část může běžet na externím GPU notebooku

2. SAAS CLOUD

cloudová verze
multi-tenant architektura

---

## 10. OBCHODNÍ MODEL

subscription per truck

10–20 € za kamion / měsíc

---

## 11. DLOUHODOBÁ VIZE

Transport Operating System

kompletní operační systém pro dopravní firmy.

---

# PART 2 — ENGLISH VERSION

## 1. PROJECT PURPOSE

The goal is to create an intelligent operational platform for trucking companies that automates operations and centralizes operational data.

---

## 2. INDUSTRY PROBLEM

Transport companies rely on fragmented tools:

email
phone
messaging apps
accounting software
GPS
spreadsheets

This fragmentation causes operational inefficiencies.

---

## 3. PILOT CUSTOMER

15 owned trucks
5 subcontracted trucks

---

## 4. INFRASTRUCTURE

Beelink GTi15 Ultra
96GB RAM
2TB NVMe

AI compute node:
Lenovo LOQ laptop

Archive storage:
WD Purple 4TB

---

## 5. SYSTEM ARCHITECTURE

Modular platform with services:

Order Processing
Driver Communication
Document Processing
Fleet Management
Trailer Management
Fuel Monitoring
Maintenance
Analytics

---

## 6. CORE WORKFLOWS

Email order → AI parsing → order creation

Driver message → AI interpretation → automated response

CMR photo → OCR → validation → archive

---

## 7. MVP

Automatic order ingestion
Driver communication
CMR upload
Dispatcher dashboard

---

## 8. FUTURE MODULES

Truck tracking
Technical inspection alerts
Fuel monitoring
Trailer equipment tracking
Theft detection

---

## 9. DEPLOYMENT MODELS

LOCAL HYBRID

Company server + AI node

SAAS CLOUD

Multi-tenant architecture

---

## 10. BUSINESS MODEL

10–20 € per truck per month

---

## 11. LONG TERM VISION

Transport Operating System

AI powered logistics operations platform.

