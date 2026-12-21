export const STARTER_DATASETS = [
  {
    id: 'fraud',
    title: 'Credit Card Fraud Detection',
    filename: 'starter_credit_fraud_300.csv',
    problemType: 'Classification',
    target: 'Is_Fraud',
    rows: 300,
    cols: 7,
    description: 'Imbalanced transaction dataset with Amount, Hour, Velocity & Foreign flags.',
    buildCsv: () => {
      const headers = ['Amount', 'Transaction_Hour', 'Distance_From_Home_KM', 'Merchant_Category', 'Channel', 'Prior_Failed_Pins', 'Is_Fraud'];
      const cats = ['Grocery', 'Electronics', 'Travel', 'Dining', 'Online_Retail'];
      const channels = ['POS', 'Web', 'Mobile', 'ATM'];
      const lines = [headers.join(',')];
      for (let i = 0; i < 300; i++) {
        const isFraud = i % 7 === 0 ? 1 : 0;
        const amount = isFraud ? (220 + ((i * 53) % 950)).toFixed(2) : (8 + ((i * 19) % 160)).toFixed(2);
        const hour = isFraud ? (i * 3) % 5 : 8 + ((i * 5) % 14);
        const dist = isFraud ? (35 + ((i * 17) % 240)).toFixed(1) : (0.5 + ((i * 7) % 18)).toFixed(1);
        const cat = cats[(i + (isFraud ? 1 : 0)) % cats.length];
        const ch = channels[(i * 3 + isFraud) % channels.length];
        const fails = isFraud ? 1 + (i % 3) : (i % 19 === 0 ? 1 : 0);
        lines.push([amount, hour, dist, cat, ch, fails, isFraud].join(','));
      }
      return lines.join('\n');
    },
  },
  {
    id: 'attrition',
    title: 'Employee Attrition Analytics',
    filename: 'starter_employee_attrition_250.csv',
    problemType: 'Classification',
    target: 'Attrition',
    rows: 250,
    cols: 7,
    description: 'HR retention dataset with Age, Department, MonthlyIncome, OverTime & Tenure.',
    buildCsv: () => {
      const headers = ['Age', 'Department', 'MonthlyIncome', 'JobSatisfaction', 'YearsAtCompany', 'OverTime', 'Attrition'];
      const depts = ['Engineering', 'Sales', 'Finance', 'Operations'];
      const lines = [headers.join(',')];
      for (let i = 0; i < 250; i++) {
        const overTime = i % 3 === 0 ? 'Yes' : 'No';
        const sat = 1 + (i % 4);
        const tenure = 1 + ((i * 3) % 14);
        const income = 3200 + ((i * 410) % 9800);
        const age = 22 + ((i * 7) % 34);
        const leave = overTime === 'Yes' && sat <= 2 && tenure <= 4 ? 'Yes' : 'No';
        lines.push([age, depts[i % depts.length], income, sat, tenure, overTime, leave].join(','));
      }
      return lines.join('\n');
    },
  },
  {
    id: 'housing',
    title: 'Smart Home Valuation',
    filename: 'starter_smart_housing_250.csv',
    problemType: 'Regression',
    target: 'price_usd',
    rows: 250,
    cols: 7,
    description: 'Real-estate pricing regression dataset with SqFt, Bedrooms, Location & Age.',
    buildCsv: () => {
      const headers = ['area_sqft', 'bedrooms', 'bathrooms', 'age_years', 'neighborhood', 'garage_spaces', 'price_usd'];
      const hoods = ['Downtown', 'Suburbs', 'Lakeside', 'TechPark'];
      const hoodBonus = { Downtown: 65000, Suburbs: 25000, Lakeside: 85000, TechPark: 75000 };
      const lines = [headers.join(',')];
      for (let i = 0; i < 250; i++) {
        const sqft = 850 + ((i * 97) % 2400);
        const beds = 1 + (i % 5);
        const baths = Math.max(1, beds - (i % 2));
        const age = (i * 3) % 35;
        const hood = hoods[i % hoods.length];
        const garage = i % 3;
        const price = Math.round(sqft * 195 + beds * 18000 + baths * 12000 - age * 1400 + garage * 11000 + hoodBonus[hood]);
        lines.push([sqft, beds, baths, age, hood, garage, price].join(','));
      }
      return lines.join('\n');
    },
  },
];

export default STARTER_DATASETS;
