# 🌊 Machine Learning-Based Water Body Classification with Index-Driven Turbidity Analysis

![Google Earth Engine](https://img.shields.io/badge/Platform-Google%20Earth%20Engine-34A853?logo=googleearth&logoColor=white)
![JavaScript](https://img.shields.io/badge/Language-JavaScript-F7DF1E?logo=javascript&logoColor=black)
![Sentinel-2](https://img.shields.io/badge/Data-Sentinel--2-blue)
![Random Forest](https://img.shields.io/badge/ML-Random%20Forest-orange)

## 📌 Project Overview

This project presents an automated workflow for **water body classification** and **turbidity analysis** using **Sentinel-2 multispectral satellite imagery** on the **Google Earth Engine (GEE)** platform.

The workflow combines spectral indices (**NDWI**, **MNDWI**, and **NDTI**) with a **Random Forest classifier** to accurately identify inland water bodies and classify turbidity levels. A multi-temporal analysis was conducted for **2018, 2020, 2022, and 2024** over **Krishna District, Andhra Pradesh, India**. :contentReference[oaicite:0]{index=0}

---

## 🎯 Objectives

- Extract inland water bodies using Sentinel-2 imagery.
- Delineate water using NDWI and MNDWI.
- Estimate water turbidity using NDTI.
- Classify turbidity using a Random Forest model.
- Compare spatial and temporal changes from 2018–2024.
- Generate maps and visualizations for environmental monitoring.

---

## 🛰 Dataset

| Parameter | Details |
|----------|---------|
| Satellite | Sentinel-2 MSI Surface Reflectance |
| Platform | Google Earth Engine |
| Study Area | Krishna District, Andhra Pradesh, India |
| Spatial Resolution | 10 m |
| Years Analysed | 2018, 2020, 2022, 2024 |

---

## 🛠 Technologies Used

- Google Earth Engine (GEE)
- JavaScript
- Sentinel-2 MSI
- Random Forest Classification
- NDWI
- MNDWI
- NDTI

---

## 📂 Repository Structure

```text
rfa-gee/
│
├── README.md
│
├── assets/
│   ├── area_bar_chart.png
│   ├── area_line_chart.png
│   ├── study_area.png
│   ├── turbidity_trend_chart.png
│   └── Screenshot.png
│
├── results/
│   ├── rfa_maps/
│   │   ├── rfa_2018.png
│   │   ├── rfa_2020.png
│   │   ├── rfa_2022.png
│   │   └── rfa_2024.png
│   │
│   └── turbidity_maps/
│       ├── ndti_map_2018.png
│       ├── ndti_map_2020.png
│       ├── ndti_map_2022.png
│       └── ndti_map_2024.png
│
└── scripts/
    ├── Water_Spread.js
    └── Turbidity_Analysis.js
```

---

## 🔄 Workflow

1. Load Sentinel-2 imagery.
2. Apply cloud masking and image preprocessing.
3. Calculate **NDWI** and **MNDWI** for water extraction.
4. Compute **NDTI** for turbidity estimation.
5. Train a **Random Forest classifier** using labelled samples.
6. Generate water classification and turbidity maps.
7. Compare temporal changes across multiple years.
8. Visualize trends using bar and line charts.

---

## 📊 Results

### 🗺 Random Forest Classification

The Random Forest classifier was used to classify inland water bodies across four different years.

| 2018 | 2020 |
|------|------|
| ![](results/rfa_maps/rfa_2018.png) | ![](results/rfa_maps/rfa_2020.png) |

| 2022 | 2024 |
|------|------|
| ![](results/rfa_maps/rfa_2022.png) | ![](results/rfa_maps/rfa_2024.png) |

---

### 🌊 Turbidity Analysis (NDTI)

The Normalized Difference Turbidity Index (NDTI) was used to estimate turbidity variations.

| 2018 | 2020 |
|------|------|
| ![](results/turbidity_maps/ndti_map_2018.png) | ![](results/turbidity_maps/ndti_map_2020.png) |

| 2022 | 2024 |
|------|------|
| ![](results/turbidity_maps/ndti_map_2022.png) | ![](results/turbidity_maps/ndti_map_2024.png) |

---

### 📈 Water Area Comparison

#### Area Distribution

![](assets/area_bar_chart.png)

#### Temporal Trend

![](assets/area_line_chart.png)

---

## 🚀 Key Features

- Automated water body extraction
- Random Forest-based turbidity classification
- Multi-year change detection
- Cloud-based processing using Google Earth Engine
- Spatial visualization of water quality trends

---

## 📌 Future Improvements

- Incorporate regression-based turbidity prediction.
- Integrate additional machine learning models (XGBoost, LightGBM).
- Build a web dashboard for interactive visualization.
- Extend the workflow to larger river basins.

---

## 👩‍💻 Author

**Harika Anumalashetty**

B.Tech – Information Technology

Siddhartha Academy of Higher Education

GitHub: https://github.com/harikad2

---

### ⭐ If you found this project interesting, please consider giving it a star!