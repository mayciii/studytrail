export const phases = [
  [
    "Jan – Mar · Flexible target",
    "Associate Data Scientist in Python",
    "Introduction to Python|Intermediate Python|Manipulate tables with pandas|Join datasets with pandas|Python statistics basics|Plot with Matplotlib|Explore patterns with Seaborn|Define Python functions|Python toolbox · iterators and generators|Explore datasets in Python|Handle categorical variables|Communicate data insights|Import data into Python|Clean messy datasets|Work with dates and times|Write reusable Python functions|Fit regression models with statsmodels|Sample data in Python|Test hypotheses in Python|Design experiments|Supervised learning with scikit-learn|Unsupervised learning in Python|Train tree-based models",
  ],
  [
    "Apr",
    "Business analytics",
    "SQL joins, CTEs and subqueries|Window functions|Power BI data modeling and DAX|Choose business KPIs|Project · Compare Barako Brew sales in Python and Power BI and recommend one action",
  ],
  [
    "May – Jun",
    "Machine learning",
    "Regression and classification|Clustering|Decision trees and random forests|Feature engineering|Evaluate on held-out data|Tune hyperparameters|Project · Predict churn and explain who to prioritize",
  ],
  [
    "Jul",
    "Artificial intelligence",
    "Neural networks and deep learning|PyTorch basics|Natural language processing|Computer vision basics|Bias and AI ethics|Project · Classify customer reviews and inspect mistakes",
  ],
  [
    "Aug",
    "Generative AI",
    "LLMs and prompt design|Connect an AI API|Embeddings and vector databases|Retrieval-augmented generation|AI agents|Evaluate answers against source data|Project · Build a CSV assistant for business questions",
  ],
  [
    "Sep",
    "Deployment & portfolio",
    "Document projects on GitHub|Build a Streamlit interface|Serve predictions with FastAPI|Docker basics|Deploy your best app|Update your résumé and portfolio|Practice an interview and apply for internships",
  ],
];
export const tasks = phases.flatMap(([date, title, list], p) =>
  list.split("|").map((name) => ({ name, p })),
);
export const practice = [
  "Netflix film analysis",
  "NYC school results",
  "Nobel Prize charts",
  "Los Angeles crime trends",
  "Prepare customer records",
  "Airbnb market analysis",
  "Assessment · import and clean data",
  "Insurance claim predictions",
  "Soccer hypothesis test",
  "Agricultural predictions",
  "Penguin clusters",
  "Rental duration predictions",
];
