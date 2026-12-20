import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Upload, CheckCircle2, FileText, ArrowLeft, ArrowRight, Sparkles, Database, Loader2 } from 'lucide-react';
import { useDataset } from '../context/DatasetContext';
import { parseCSVPreview } from '../utils/validators';
import PageHeader from '../components/layout/PageHeader';
import FileUpload from '../components/datasets/FileUpload';
import DatasetPreview from '../components/datasets/DatasetPreview';
import Button from '../components/common/Button';
import Badge from '../components/common/Badge';

const STARTER_DATASETS = [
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

export const UploadDataset = () => {
  const navigate = useNavigate();
  const { addDataset, setSelectedDatasetId } = useDataset();
  const [parsedDataset, setParsedDataset] = useState(null);
  const [isSaved, setIsSaved] = useState(false);
  const [loadingStarterId, setLoadingStarterId] = useState(null);

  const handleDatasetParsed = async (datasetInfo) => {
    try {
      const saved = await addDataset({
        ...datasetInfo,
        type:
          datasetInfo.type ||
          (datasetInfo.name.toLowerCase().includes('housing') ? 'Regression' : 'Classification'),
      });
      setParsedDataset(saved);
      setIsSaved(true);
      setSelectedDatasetId(saved.id);
    } catch (err) {
      console.error('Failed to add dataset:', err);
    }
  };

  const handleLoadStarter = async (starter) => {
    setLoadingStarterId(starter.id);
    try {
      const csvText = starter.buildCsv();
      const file = new File([csvText], starter.filename, { type: 'text/csv' });
      const parsed = parseCSVPreview(csvText, 10);
      await handleDatasetParsed({
        file,
        name: starter.filename,
        type: starter.problemType,
        fileSize: `${(file.size / 1024).toFixed(1)} KB`,
        totalRows: parsed.totalRows || starter.rows,
        totalColumns: parsed.totalColumns || starter.cols,
        columnsList: parsed.columnsList || [],
        previewRows: parsed.previewRows || [],
        missingValues: 0,
        duplicates: 0,
      });
    } finally {
      setLoadingStarterId(null);
    }
  };

  const handleContinueToExplorer = () => {
    if (parsedDataset) {
      setSelectedDatasetId(parsedDataset.id);
      navigate('/data-explorer');
    }
  };

  const handleContinueToPreprocessing = () => {
    if (parsedDataset) {
      setSelectedDatasetId(parsedDataset.id);
      navigate('/preprocessing');
    }
  };

  return (
    <div className="flex flex-col gap-6 max-w-5xl mx-auto">
      {/* Header */}
      <PageHeader
        title="Upload CSV Dataset"
        subtitle="Upload a raw or processed CSV dataset to begin data profiling, feature engineering, and model training."
        actions={
          <Button
            variant="secondary"
            size="sm"
            leftIcon={ArrowLeft}
            onClick={() => navigate('/datasets')}
          >
            Back to Datasets
          </Button>
        }
      />

      {/* Main Upload Zone */}
      {!parsedDataset ? (
        <div className="flex flex-col gap-6">
          <FileUpload onDatasetParsed={handleDatasetParsed} />

          {/* 1-Click Curated Starter Datasets */}
          <div className="neu-card p-5 flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#2E3F66]">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-purple-400" />
                <div>
                  <h3 className="text-sm font-bold text-white">1-Click Starter Datasets</h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Want to test AutoML right away? Load a clean curated CSV directly into your cloud workspace.
                  </p>
                </div>
              </div>
              <Badge variant="purple" size="xs">Instant Demo Ready</Badge>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {STARTER_DATASETS.map((starter) => {
                const isBusy = loadingStarterId === starter.id;
                return (
                  <div
                    key={starter.id}
                    className="rounded-xl border border-[#2E3F66] bg-[#0D1323]/70 p-4 flex flex-col justify-between gap-3 hover:border-purple-400/60 transition-colors"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <div className="p-1.5 rounded-lg bg-purple-500/10 border border-purple-500/35 text-purple-400">
                          <Database className="w-4 h-4" />
                        </div>
                        <Badge variant={starter.problemType === 'Classification' ? 'purple' : 'blue'} size="xs">
                          {starter.problemType}
                        </Badge>
                      </div>
                      <h4 className="text-xs font-bold text-white">{starter.title}</h4>
                      <p className="text-[11px] text-slate-400 mt-1 leading-relaxed">
                        {starter.description}
                      </p>
                      <div className="mt-2.5 text-[10px] font-mono text-slate-400">
                        {starter.rows} rows • {starter.cols} cols • Target: <span className="text-emerald-400">{starter.target}</span>
                      </div>
                    </div>

                    <Button
                      variant="outline"
                      size="xs"
                      disabled={Boolean(loadingStarterId)}
                      onClick={() => handleLoadStarter(starter)}
                      className="w-full justify-center"
                    >
                      {isBusy ? (
                        <span className="inline-flex items-center gap-1.5">
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          Uploading...
                        </span>
                      ) : (
                        'Load Starter Dataset'
                      )}
                    </Button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-6">
          {/* Upload Success Banner */}
          <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/45 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
              <div>
                <h4 className="text-sm font-bold text-white">
                  Dataset "{parsedDataset.name}" Ready
                </h4>
                <p className="text-xs text-slate-300">
                  {parsedDataset.rows?.toLocaleString()} rows and {parsedDataset.columns} columns successfully indexed.
                </p>
              </div>
            </div>
            <button
              onClick={() => {
                setParsedDataset(null);
                setIsSaved(false);
              }}
              className="text-xs text-slate-400 hover:text-white underline"
            >
              Upload another file
            </button>
          </div>

          {/* Dataset Preview Component */}
          <DatasetPreview
            dataset={parsedDataset}
            onContinueToExplorer={handleContinueToExplorer}
            onContinueToPreprocessing={handleContinueToPreprocessing}
          />
        </div>
      )}
    </div>
  );
};

export default UploadDataset;
