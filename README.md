# Zomato Restaurant Pricing and Customer Preference Analysis – Bengaluru

## Business Problem Statement

The restaurant industry operates in a highly competitive and dynamic market where pricing, customer preferences, and service quality directly influence demand and revenue. Restaurants must strategically determine their pricing, target customer segments, and service offerings to maximize profitability while maintaining customer satisfaction.

This project analyzes restaurant data from Bengaluru to identify patterns in pricing, demand, customer preferences, and revenue generation. Using historical restaurant data such as ratings, votes, cost for two people, and service features like online ordering, the project aims to:

* Identify different restaurant market segments (budget, mid-range, premium)
* Understand the relationship between pricing and customer demand
* Predict restaurant demand levels based on key features
* Estimate revenue potential using predictive modeling
* Provide actionable business insights for pricing optimization and revenue maximization

The insights generated from this analysis can help restaurant owners make data-driven decisions regarding pricing strategies, market positioning, and customer targeting.

---

## Economic Concepts Applied

This project applies several fundamental economic and business principles:

### 1. Demand and Supply Relationship

Customer demand is influenced by pricing, quality, and accessibility. By analyzing ratings, votes, and pricing, the project identifies how price changes affect demand levels.

### 2. Price Elasticity of Demand

The project evaluates how sensitive customer demand is to changes in pricing. Restaurants in different pricing segments (budget vs premium) experience different demand responses.

### 3. Market Segmentation

Using clustering techniques, restaurants are grouped into distinct customer segments based on pricing and ratings. These segments represent different consumer groups with varying purchasing power and preferences.

### 4. Revenue Optimization

Revenue is influenced by pricing, customer demand, and service quality. By modeling revenue relationships, the project identifies key factors that maximize restaurant profitability.

### 5. Consumer Preference Theory

Customer ratings and votes serve as indicators of consumer satisfaction and preference. Higher ratings often correlate with higher demand and revenue.

### 6. Competitive Market Structure

Restaurants operate in a competitive environment where differentiation through pricing, service quality, and customer experience determines success.

---

## AI Techniques Used

This project uses multiple machine learning and data analysis techniques to extract insights and build predictive models.

### 1. K-Means Clustering (Unsupervised Learning)

Purpose: Customer and Restaurant Segmentation

K-Means clustering is used to group restaurants into distinct clusters based on pricing and ratings. This helps identify:

* Budget restaurants (low cost, moderate demand)
* Mid-range restaurants (moderate cost, high demand)
* Premium restaurants (high cost, high revenue potential)

Business Value:
Helps businesses identify their market position and target appropriate customer segments.

---

### 2. Logistic Regression (Supervised Learning)

Purpose: Demand Prediction

Logistic regression is used to predict whether a restaurant will experience high demand based on features such as:

* Pricing
* Online ordering availability
* Customer ratings

Output:
Binary classification:

* High Demand Restaurant
* Low Demand Restaurant

Business Value:
Helps businesses predict demand and optimize operational planning.

---

### 3. Linear Regression (Supervised Learning)

Purpose: Revenue Prediction

Linear regression is used to predict restaurant revenue based on:

* Rating
* Number of votes (customer engagement)
* Pricing

Business Value:
Helps businesses estimate revenue potential and optimize pricing strategies.

---

### 4. Exploratory Data Analysis (EDA)

Purpose: Pattern and Trend Identification

EDA is used to:

* Identify correlations between pricing and demand
* Analyze customer preference patterns
* Understand revenue distribution
* Detect market segments

Business Value:
Provides actionable insights for strategic decision-making.

---

## Project Outcome

The project successfully identifies restaurant segments, predicts demand, and estimates revenue potential. The results provide valuable business insights that can help restaurant owners optimize pricing, improve customer targeting, and increase profitability using data-driven strategies.
