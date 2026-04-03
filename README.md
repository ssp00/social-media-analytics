# 📊 Social Media Campaign Analytics Dashboard

A machine learning-powered analytics dashboard for tracking social media campaign performance across 5 platforms (Instagram, Twitter, Reddit, YouTube, Facebook).

![Dashboard Preview](https://img.shields.io/badge/Status-Live-brightgreen) ![Python](https://img.shields.io/badge/Python-3.10+-blue) ![Flask](https://img.shields.io/badge/Flask-3.x-lightgrey)

## Features

- **📈 Campaign Performance** — Track engagement metrics across 23 campaigns
- **📱 Platform Comparison** — Radar & bar charts comparing 5 social platforms
- **💎 Engagement Trends** — Monthly, hourly, and daily engagement patterns
- **💬 Sentiment Analysis** — Sentiment distribution, emotion breakdown, topic analysis
- **🔮 AI Forecast** — Predict sentiment using a trained Random Forest model
- **🤖 Model Performance** — Compare 3 ML models (Logistic Regression, Random Forest, XGBoost)

## Tech Stack

| Component | Technology |
|-----------|-----------|
| Backend | Flask (Python) |
| Frontend | HTML, CSS, JavaScript |
| Charts | Chart.js |
| ML Models | scikit-learn, XGBoost |
| Data | Pandas, NumPy |

## Setup & Run

```bash
# 1. Clone the repo
git clone <your-repo-url>
cd DA-project

# 2. Install dependencies
pip install -r requirements.txt

# 3. Run the Jupyter notebook first (trains models & exports .pkl files)
jupyter notebook model_comparison.ipynb
# Run all cells to generate model artifacts

# 4. Start the dashboard
python app.py

# 5. Open http://localhost:5000
```

## Project Structure

```
├── app.py                          # Flask backend with API endpoints
├── model_comparison.ipynb          # Jupyter notebook — ML model comparison
├── Social Media Engagement Dataset.csv  # Dataset (12,000 posts)
├── requirements.txt                # Python dependencies
├── templates/
│   └── index.html                  # Dashboard HTML
├── static/
│   ├── css/
│   │   └── style.css               # Premium dark theme
│   └── js/
│       └── dashboard.js            # Chart.js + API integration
└── README.md
```

## Dataset

- **12,000 posts** across 5 platforms
- **10 brands** (Google, Microsoft, Apple, Nike, etc.)
- **23 campaigns** in 3 phases (Pre-Launch, Launch, Post-Launch)
- Features include: engagement rate, sentiment score, toxicity, impressions, etc.

## ML Models

| Model | Accuracy | F1-Score |
|-------|----------|----------|
| Logistic Regression | ~35% | ~35% |
| **Random Forest** 🏆 | **~38%** | **~38%** |
| XGBoost | ~38% | ~38% |

The **Random Forest** classifier was selected as the best model and is used in the dashboard's forecasting feature.

## License

MIT
