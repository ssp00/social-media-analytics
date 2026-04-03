"""
Flask Backend for Social Media Campaign Analytics Dashboard
"""
from flask import Flask, render_template, jsonify, request
import pandas as pd
import numpy as np
import joblib
import os
from datetime import datetime

app = Flask(__name__)

# ─── Load Data & Model Artifacts ──────────────────────────────────────────────
DATA_PATH = 'Social Media Engagement Dataset.csv'
df = pd.read_csv(DATA_PATH)
df['timestamp'] = pd.to_datetime(df['timestamp'])
df['hour'] = df['timestamp'].dt.hour
df['month'] = df['timestamp'].dt.month
df['month_name'] = df['timestamp'].dt.strftime('%b')
df['is_weekend'] = df['day_of_week'].isin(['Saturday', 'Sunday']).astype(int)

# Load model artifacts (will be available after notebook runs)
model = None
scaler = None
label_encoders = None
target_encoder = None
feature_cols = None
model_results = None

def load_model_artifacts():
    global model, scaler, label_encoders, target_encoder, feature_cols, model_results
    try:
        model = joblib.load('best_model.pkl')
        scaler = joblib.load('scaler.pkl')
        label_encoders = joblib.load('label_encoders.pkl')
        target_encoder = joblib.load('target_encoder.pkl')
        feature_cols = joblib.load('feature_cols.pkl')
        model_results = joblib.load('model_results.pkl')
        print("✅ Model artifacts loaded successfully!")
        return True
    except Exception as e:
        print(f"⚠️ Could not load model artifacts: {e}")
        return False

load_model_artifacts()


# ─── Routes ───────────────────────────────────────────────────────────────────
@app.route('/')
def index():
    return render_template('index.html')


@app.route('/api/overview')
def api_overview():
    """KPI summary statistics"""
    total_posts = len(df)
    avg_engagement = round(df['engagement_rate'].mean(), 4)
    total_impressions = int(df['impressions'].sum())
    total_likes = int(df['likes_count'].sum())
    total_shares = int(df['shares_count'].sum())
    total_comments = int(df['comments_count'].sum())
    top_platform = df.groupby('platform')['engagement_rate'].mean().idxmax()
    avg_sentiment = round(df['sentiment_score'].mean(), 4)
    num_campaigns = df['campaign_name'].nunique()
    num_brands = df['brand_name'].nunique()
    
    return jsonify({
        'total_posts': total_posts,
        'avg_engagement': avg_engagement,
        'total_impressions': total_impressions,
        'total_likes': total_likes,
        'total_shares': total_shares,
        'total_comments': total_comments,
        'top_platform': top_platform,
        'avg_sentiment': avg_sentiment,
        'num_campaigns': num_campaigns,
        'num_brands': num_brands
    })


@app.route('/api/platform-comparison')
def api_platform_comparison():
    """Engagement metrics broken down by platform"""
    platform_stats = df.groupby('platform').agg({
        'likes_count': 'mean',
        'shares_count': 'mean',
        'comments_count': 'mean',
        'impressions': 'mean',
        'engagement_rate': 'mean',
        'sentiment_score': 'mean',
        'post_id': 'count'
    }).round(4)
    platform_stats.columns = ['avg_likes', 'avg_shares', 'avg_comments', 
                               'avg_impressions', 'avg_engagement', 'avg_sentiment', 'post_count']
    
    return jsonify({
        'platforms': platform_stats.index.tolist(),
        'data': platform_stats.to_dict('index')
    })


@app.route('/api/engagement-trends')
def api_engagement_trends():
    """Time-series engagement data by month"""
    # Monthly trends
    monthly = df.groupby(df['timestamp'].dt.to_period('M')).agg({
        'engagement_rate': 'mean',
        'likes_count': 'sum',
        'shares_count': 'sum',
        'comments_count': 'sum',
        'impressions': 'sum',
        'post_id': 'count'
    }).round(4)
    monthly.index = monthly.index.astype(str)
    monthly.columns = ['avg_engagement', 'total_likes', 'total_shares', 
                        'total_comments', 'total_impressions', 'post_count']
    
    # Hourly engagement pattern
    hourly = df.groupby('hour')['engagement_rate'].mean().round(4)
    
    # Day of week engagement
    day_order = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
    daily = df.groupby('day_of_week')['engagement_rate'].mean().reindex(day_order).round(4)
    
    return jsonify({
        'monthly': {
            'labels': monthly.index.tolist(),
            'data': monthly.to_dict('index')
        },
        'hourly': {
            'labels': hourly.index.tolist(),
            'values': hourly.values.tolist()
        },
        'daily': {
            'labels': daily.index.tolist(),
            'values': daily.values.tolist()
        }
    })


@app.route('/api/campaign-performance')
def api_campaign_performance():
    """Campaign-level performance metrics"""
    # By campaign
    campaign_stats = df.groupby('campaign_name').agg({
        'engagement_rate': 'mean',
        'likes_count': 'sum',
        'shares_count': 'sum',
        'comments_count': 'sum',
        'impressions': 'sum',
        'post_id': 'count',
        'sentiment_score': 'mean'
    }).round(4)
    campaign_stats.columns = ['avg_engagement', 'total_likes', 'total_shares',
                               'total_comments', 'total_impressions', 'post_count', 'avg_sentiment']
    campaign_stats = campaign_stats.sort_values('avg_engagement', ascending=False)
    
    # By campaign phase
    phase_stats = df.groupby('campaign_phase').agg({
        'engagement_rate': 'mean',
        'likes_count': 'mean',
        'shares_count': 'mean',
        'comments_count': 'mean',
        'impressions': 'mean',
        'sentiment_score': 'mean',
        'post_id': 'count'
    }).round(4)
    phase_stats.columns = ['avg_engagement', 'avg_likes', 'avg_shares',
                            'avg_comments', 'avg_impressions', 'avg_sentiment', 'post_count']
    
    # By brand
    brand_stats = df.groupby('brand_name').agg({
        'engagement_rate': 'mean',
        'likes_count': 'sum',
        'impressions': 'sum',
        'post_id': 'count',
        'sentiment_score': 'mean'
    }).round(4)
    brand_stats.columns = ['avg_engagement', 'total_likes', 'total_impressions', 'post_count', 'avg_sentiment']
    brand_stats = brand_stats.sort_values('avg_engagement', ascending=False)
    
    return jsonify({
        'campaigns': {
            'labels': campaign_stats.index.tolist(),
            'data': campaign_stats.to_dict('index')
        },
        'phases': {
            'labels': phase_stats.index.tolist(),
            'data': phase_stats.to_dict('index')
        },
        'brands': {
            'labels': brand_stats.index.tolist(),
            'data': brand_stats.to_dict('index')
        }
    })


@app.route('/api/sentiment-distribution')
def api_sentiment_distribution():
    """Sentiment and emotion breakdown"""
    # Sentiment distribution
    sentiment = df['sentiment_label'].value_counts().to_dict()
    
    # Emotion distribution
    emotion = df['emotion_type'].value_counts().to_dict()
    
    # Sentiment by platform
    sent_by_platform = pd.crosstab(df['platform'], df['sentiment_label']).to_dict('index')
    
    # Sentiment by campaign phase
    sent_by_phase = pd.crosstab(df['campaign_phase'], df['sentiment_label']).to_dict('index')
    
    # Topic category distribution  
    topic = df['topic_category'].value_counts().to_dict()
    
    # Avg toxicity by platform
    toxicity = df.groupby('platform')['toxicity_score'].mean().round(4).to_dict()
    
    return jsonify({
        'sentiment': sentiment,
        'emotion': emotion,
        'sentiment_by_platform': sent_by_platform,
        'sentiment_by_phase': sent_by_phase,
        'topic_category': topic,
        'toxicity_by_platform': toxicity
    })


@app.route('/api/forecast', methods=['POST'])
def api_forecast():
    """Predict sentiment for given input features"""
    if model is None:
        return jsonify({'error': 'Model not loaded. Run the notebook first.'}), 503
    
    try:
        data = request.json
        
        # Build feature vector
        input_features = {}
        categorical_features = ['platform', 'day_of_week', 'language', 'topic_category', 
                                'emotion_type', 'campaign_phase']
        numerical_features = ['toxicity_score', 'likes_count', 'shares_count', 'comments_count',
                              'impressions', 'engagement_rate', 'user_past_sentiment_avg',
                              'user_engagement_growth', 'buzz_change_rate', 'hour', 'month']
        
        for col in feature_cols:
            if col in categorical_features:
                le = label_encoders[col]
                val = data.get(col, le.classes_[0])
                if val in le.classes_:
                    input_features[col] = le.transform([val])[0]
                else:
                    input_features[col] = 0
            elif col == 'is_weekend':
                input_features[col] = int(data.get('day_of_week', 'Monday') in ['Saturday', 'Sunday'])
            else:
                input_features[col] = float(data.get(col, 0))
        
        # Create DataFrame
        input_df = pd.DataFrame([input_features])[feature_cols]
        
        # Scale numerical features
        input_df[numerical_features] = scaler.transform(input_df[numerical_features])
        
        # Predict
        prediction = model.predict(input_df)[0]
        probabilities = model.predict_proba(input_df)[0]
        
        predicted_label = target_encoder.inverse_transform([prediction])[0]
        prob_dict = {target_encoder.inverse_transform([i])[0]: round(float(p), 4) 
                     for i, p in enumerate(probabilities)}
        
        return jsonify({
            'prediction': predicted_label,
            'probabilities': prob_dict,
            'confidence': round(float(max(probabilities)), 4)
        })
    except Exception as e:
        return jsonify({'error': str(e)}), 400


@app.route('/api/model-info')
def api_model_info():
    """Model performance information"""
    if model_results is None:
        return jsonify({'error': 'Model results not loaded'}), 503
    
    # Feature importances
    feat_imp = model_results.get('feature_importances', {})
    sorted_features = dict(sorted(feat_imp.items(), key=lambda x: x[1], reverse=True))
    
    return jsonify({
        'comparison': model_results['comparison_df'],
        'best_model': model_results['best_model_name'],
        'target_classes': model_results['target_classes'],
        'feature_importances': sorted_features,
        'model_type': type(model).__name__ if model else 'Unknown'
    })


if __name__ == '__main__':
    print("\n" + "="*60)
    print("🚀 Social Media Campaign Analytics Dashboard")
    print("="*60)
    print(f"📊 Dataset: {len(df):,} posts loaded")
    print(f"🤖 Model: {'Loaded' if model else 'Not loaded (run notebook first)'}")
    print(f"🌐 Starting server at http://localhost:5000")
    print("="*60 + "\n")
    app.run(debug=True, port=5000)
