// Deterministic PRNG so generated high-row datasets are reproducible with realistic noise
const createRng = (seed) => {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

export const STARTER_DATASETS = [
  {
    id: 'fraud',
    title: 'Credit Card Fraud Detection',
    filename: 'starter_credit_fraud_5000.csv',
    problemType: 'Classification',
    target: 'Is_Fraud',
    rows: 5000,
    cols: 7,
    description: 'Imbalanced transaction dataset (5,000 rows) with Amount, Hour, Velocity & Foreign flags.',
    buildCsv: () => {
      const rand = createRng(1500);
      const headers = ['Amount', 'Transaction_Hour', 'Distance_From_Home_KM', 'Merchant_Category', 'Channel', 'Prior_Failed_Pins', 'Is_Fraud'];
      const cats = ['Grocery', 'Electronics', 'Travel', 'Dining', 'Online_Retail'];
      const channels = ['POS', 'Web', 'Mobile', 'ATM'];
      const lines = [headers.join(',')];
      for (let i = 0; i < 5000; i++) {
        const cat = cats[Math.floor(rand() * cats.length)];
        const ch = channels[Math.floor(rand() * channels.length)];
        const hour = Math.floor(rand() * 24);
        const amount = Number((8 + Math.pow(rand(), 1.8) * 1200).toFixed(2));
        const dist = Number((0.4 + Math.pow(rand(), 1.6) * 260).toFixed(1));
        const fails = rand() < 0.78 ? 0 : rand() < 0.92 ? 1 : rand() < 0.98 ? 2 : 3;

        let logit = -3.4;
        logit += (amount - 250) * 0.0035;
        logit += (dist - 40) * 0.015;
        logit += fails * 1.15;
        if (hour <= 5 || hour >= 23) logit += 1.1;
        if (cat === 'Electronics' || cat === 'Travel') logit += 0.55;
        if (ch === 'Web' || ch === 'ATM') logit += 0.45;
        logit += (rand() - 0.5) * 1.1;

        const isFraud = rand() < 1 / (1 + Math.exp(-logit)) ? 1 : 0;
        const amountCell = rand() < 0.015 ? '' : amount.toFixed(2);
        lines.push([amountCell, hour, dist, cat, ch, fails, isFraud].join(','));
      }
      return lines.join('\n');
    },
  },
  {
    id: 'attrition',
    title: 'Employee Attrition Analytics',
    filename: 'starter_employee_attrition_6000.csv',
    problemType: 'Classification',
    target: 'Attrition',
    rows: 6000,
    cols: 7,
    description: 'HR retention dataset (6,000 rows) with Age, Department, MonthlyIncome, OverTime & Tenure.',
    buildCsv: () => {
      const rand = createRng(2600);
      const headers = ['Age', 'Department', 'MonthlyIncome', 'JobSatisfaction', 'YearsAtCompany', 'OverTime', 'Attrition'];
      const depts = ['Engineering', 'Sales', 'Finance', 'Operations'];
      const lines = [headers.join(',')];
      for (let i = 0; i < 6000; i++) {
        const age = Math.round(21 + rand() * 38);
        const dept = depts[Math.floor(rand() * depts.length)];
        const overTime = rand() < 0.32 ? 'Yes' : 'No';
        const sat = 1 + Math.floor(rand() * 4);
        const tenure = Math.max(0, Math.round(rand() * Math.min(20, age - 20)));
        const income = Math.round(2800 + tenure * 320 + (dept === 'Engineering' || dept === 'Finance' ? 1400 : 0) + rand() * 6500);

        let logit = -1.6;
        if (overTime === 'Yes') logit += 1.35;
        if (dept === 'Sales') logit += 0.45;
        logit -= sat * 0.45;
        logit -= tenure * 0.09;
        logit -= (income - 5000) * 0.00018;
        logit += (rand() - 0.5) * 1.1;

        const leave = rand() < 1 / (1 + Math.exp(-logit)) ? 'Yes' : 'No';
        const incomeCell = rand() < 0.015 ? '' : income;
        lines.push([age, dept, incomeCell, sat, tenure, overTime, leave].join(','));
      }
      return lines.join('\n');
    },
  },
  {
    id: 'housing',
    title: 'Smart Home Valuation',
    filename: 'starter_smart_housing_7000.csv',
    problemType: 'Regression',
    target: 'price_usd',
    rows: 7000,
    cols: 7,
    description: 'Real-estate pricing regression dataset (7,000 rows) with SqFt, Bedrooms, Location & Age.',
    buildCsv: () => {
      const rand = createRng(3700);
      const headers = ['area_sqft', 'bedrooms', 'bathrooms', 'age_years', 'neighborhood', 'garage_spaces', 'price_usd'];
      const hoods = ['Downtown', 'Suburbs', 'Lakeside', 'TechPark'];
      const hoodBonus = { Downtown: 65000, Suburbs: 25000, Lakeside: 85000, TechPark: 75000 };
      const lines = [headers.join(',')];
      for (let i = 0; i < 7000; i++) {
        const sqft = Math.round(750 + rand() * 2850);
        const beds = Math.max(1, Math.min(6, Math.round(sqft / 650 + (rand() - 0.4))));
        const baths = Math.max(1, Math.min(5, beds - (rand() < 0.45 ? 1 : 0)));
        const age = Math.floor(rand() * 42);
        const hood = hoods[Math.floor(rand() * hoods.length)];
        const garage = Math.floor(rand() * 4);
        const noise = (rand() - 0.5) * 28000;
        const price = Math.max(
          85000,
          Math.round(sqft * 195 + beds * 18000 + baths * 12000 - age * 1450 + garage * 11000 + hoodBonus[hood] + noise)
        );
        const ageCell = rand() < 0.015 ? '' : age;
        lines.push([sqft, beds, baths, ageCell, hood, garage, price].join(','));
      }
      return lines.join('\n');
    },
  },
  {
    id: 'telco_churn_7k',
    title: 'Telco Customer Churn (7k)',
    filename: 'starter_telco_churn_7000.csv',
    problemType: 'Classification',
    target: 'Churn',
    rows: 7000,
    cols: 9,
    description: 'High-row telecom retention dataset (7,000 rows) with contracts, billing, tickets & ~2% missing values.',
    buildCsv: () => {
      const rand = createRng(4207);
      const headers = [
        'Tenure_Months',
        'Monthly_Charges',
        'Contract_Type',
        'Internet_Service',
        'Tech_Support',
        'Payment_Method',
        'Support_Tickets',
        'AutoPay',
        'Churn',
      ];
      const contracts = ['Month-to-month', 'One year', 'Two year'];
      const internets = ['Fiber optic', 'DSL', 'No'];
      const payments = ['Electronic check', 'Credit card', 'Bank transfer', 'Mailed check'];
      const lines = [headers.join(',')];

      for (let i = 0; i < 7000; i++) {
        const contract = contracts[rand() < 0.54 ? 0 : rand() < 0.72 ? 1 : 2];
        const internet = internets[rand() < 0.46 ? 0 : rand() < 0.8 ? 1 : 2];
        const tenure =
          contract === 'Month-to-month'
            ? Math.max(1, Math.round(1 + rand() * 34))
            : Math.max(3, Math.round(12 + rand() * 60));
        const baseCharge = internet === 'Fiber optic' ? 76 : internet === 'DSL' ? 52 : 24;
        const monthly = (baseCharge + rand() * 38).toFixed(2);
        const techSupport = internet === 'No' ? 'No' : rand() < 0.42 ? 'Yes' : 'No';
        const payment = payments[Math.floor(rand() * payments.length)];
        const autoPay = payment === 'Credit card' || payment === 'Bank transfer' ? 'Yes' : rand() < 0.35 ? 'Yes' : 'No';
        const tickets = Math.floor(rand() * (contract === 'Month-to-month' ? 6 : 3));

        // Non-linear churn logit with realistic market noise
        let logit = -1.75;
        if (contract === 'Month-to-month') logit += 1.45;
        else if (contract === 'Two year') logit -= 1.25;
        if (internet === 'Fiber optic') logit += 0.55;
        if (techSupport === 'No' && internet !== 'No') logit += 0.55;
        if (payment === 'Electronic check') logit += 0.45;
        if (autoPay === 'Yes') logit -= 0.35;
        logit += (Number(monthly) - 65) * 0.018;
        logit -= tenure * 0.032;
        logit += tickets * 0.34;
        logit += (rand() - 0.5) * 1.1;

        const prob = 1 / (1 + Math.exp(-logit));
        const churn = rand() < prob ? 'Yes' : 'No';

        // Inject ~2% missing values for realistic preprocessing tests
        const tenureCell = rand() < 0.02 ? '' : tenure;
        const monthlyCell = rand() < 0.015 ? '' : monthly;

        lines.push(
          [tenureCell, monthlyCell, contract, internet, techSupport, payment, tickets, autoPay, churn].join(',')
        );
      }
      return lines.join('\n');
    },
  },
  {
    id: 'used_cars_6k',
    title: 'Used Car Price Valuation (6k)',
    filename: 'starter_used_cars_6000.csv',
    problemType: 'Regression',
    target: 'price_usd',
    rows: 6000,
    cols: 9,
    description: 'High-row automotive pricing dataset (6,000 rows) with mileage, engine, brand & depreciation.',
    buildCsv: () => {
      const rand = createRng(9106);
      const headers = [
        'Year',
        'Mileage_KM',
        'Engine_CC',
        'Horsepower',
        'Brand',
        'Fuel_Type',
        'Transmission',
        'Owner_Count',
        'price_usd',
      ];
      const brands = ['Toyota', 'Honda', 'Ford', 'Hyundai', 'BMW', 'Audi'];
      const brandMult = { Toyota: 1.08, Honda: 1.05, Ford: 0.96, Hyundai: 0.92, BMW: 1.42, Audi: 1.38 };
      const fuels = ['Petrol', 'Diesel', 'Hybrid', 'Electric'];
      const fuelBonus = { Petrol: 0, Diesel: 1400, Hybrid: 3200, Electric: 6800 };
      const lines = [headers.join(',')];

      for (let i = 0; i < 6000; i++) {
        const year = 2010 + Math.floor(rand() * 16);
        const age = 2026 - year;
        const brand = brands[Math.floor(rand() * brands.length)];
        const fuel = fuels[rand() < 0.45 ? 0 : rand() < 0.72 ? 1 : rand() < 0.9 ? 2 : 3];
        const transmission = brand === 'BMW' || brand === 'Audi' || fuel === 'Electric' || rand() < 0.65 ? 'Automatic' : 'Manual';
        const mileage = Math.round(5000 + age * (9500 + rand() * 8500));
        const engine = fuel === 'Electric' ? 0 : Math.round(1200 + rand() * 2200);
        const hp = Math.round(95 + (brand === 'BMW' || brand === 'Audi' ? 75 : 0) + (engine / 30) + rand() * 65);
        const owners = 1 + Math.floor(rand() * Math.min(4, Math.max(1, Math.ceil(age / 4))));

        const base = (16500 + hp * 92 + fuelBonus[fuel] + (transmission === 'Automatic' ? 1600 : 0)) * brandMult[brand];
        const depreciated = base * Math.pow(0.925, age) - mileage * 0.045 - (owners - 1) * 950;
        const noise = (rand() - 0.5) * 2600;
        const price = Math.max(2400, Math.round(depreciated + noise));

        const mileageCell = rand() < 0.015 ? '' : mileage;
        const hpCell = rand() < 0.015 ? '' : hp;

        lines.push(
          [year, mileageCell, engine, hpCell, brand, fuel, transmission, owners, price].join(',')
        );
      }
      return lines.join('\n');
    },
  },
  {
    id: 'loan_default_5k',
    title: 'Bank Loan Default Risk (5k)',
    filename: 'starter_loan_default_5000.csv',
    problemType: 'Classification',
    target: 'Default',
    rows: 5000,
    cols: 9,
    description: 'High-row credit risk dataset (5,000 rows) with income, DTI ratio, credit score & loan terms.',
    buildCsv: () => {
      const rand = createRng(5009);
      const headers = [
        'Annual_Income',
        'Loan_Amount',
        'Credit_Score',
        'DTI_Ratio',
        'Employment_Years',
        'Home_Ownership',
        'Loan_Purpose',
        'Delinquencies_2Y',
        'Default',
      ];
      const homes = ['Rent', 'Mortgage', 'Own'];
      const purposes = ['Debt_Consolidation', 'Home_Improvement', 'Business', 'Education', 'Medical'];
      const lines = [headers.join(',')];

      for (let i = 0; i < 5000; i++) {
        const income = Math.round(24000 + rand() * 145000);
        const loanAmt = Math.round(3000 + rand() * 42000);
        const creditScore = Math.round(520 + rand() * 310);
        const dti = Number((0.06 + rand() * 0.44).toFixed(2));
        const empYears = Math.floor(rand() * 22);
        const home = homes[rand() < 0.45 ? 0 : rand() < 0.82 ? 1 : 2];
        const purpose = purposes[Math.floor(rand() * purposes.length)];
        const delinq = rand() < 0.72 ? 0 : rand() < 0.9 ? 1 : 2;

        let logit = -1.9;
        logit += (680 - creditScore) * 0.016;
        logit += (dti - 0.25) * 4.2;
        logit += (loanAmt / Math.max(income, 1)) * 2.6;
        logit += delinq * 0.85;
        logit -= empYears * 0.04;
        if (home === 'Rent') logit += 0.35;
        else if (home === 'Own') logit -= 0.3;
        logit += (rand() - 0.5) * 1.05;

        const prob = 1 / (1 + Math.exp(-logit));
        const isDefault = rand() < prob ? 1 : 0;

        const incomeCell = rand() < 0.015 ? '' : income;
        const creditCell = rand() < 0.015 ? '' : creditScore;

        lines.push(
          [incomeCell, loanAmt, creditCell, dti, empYears, home, purpose, delinq, isDefault].join(',')
        );
      }
      return lines.join('\n');
    },
  },
];

export default STARTER_DATASETS;
