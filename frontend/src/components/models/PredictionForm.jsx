import React, { useState, useEffect, useMemo } from 'react';
import { Play, Sparkles, RotateCcw, Search, X, CheckCircle2 } from 'lucide-react';
import Button from '../common/Button';

const PRESET_CATEGORY_OPTIONS = {
  OverTime: ['Yes', 'No'],
  Department: ['Research & Development', 'Sales', 'Human Resources'],
  BusinessTravel: ['Travel_Rarely', 'Travel_Frequently', 'Non-Travel'],
  Gender: ['Male', 'Female'],
  JobRole: [
    'Research Scientist',
    'Laboratory Technician',
    'Sales Executive',
    'Manufacturing Director',
  ],
};

export const PredictionForm = ({
  model,
  dataset,
  onPredict,
  isLoading = false,
}) => {
  const [formData, setFormData] = useState({});
  const [validationErrors, setValidationErrors] = useState({});
  const [featureSearch, setFeatureSearch] = useState('');

  useEffect(() => {
    setFormData({});
    setValidationErrors({});
    setFeatureSearch('');
  }, [model?.id]);

  const columnMetaMap = useMemo(() => {
    const map = {};
    const cols = dataset?.columns_metadata || dataset?.column_metadata || [];
    cols.forEach((col) => {
      if (col?.name) map[col.name] = col;
    });
    return map;
  }, [dataset]);

  const features = useMemo(() => {
    if (Array.isArray(model?.features) && model.features.length > 0) {
      return model.features;
    }
    const cols = dataset?.columns_metadata || dataset?.column_metadata || [];
    const targetCol = model?.target || dataset?.target;
    const derived = cols
      .map((c) => c.name)
      .filter((name) => name && name !== targetCol);
    if (derived.length > 0) {
      return derived;
    }
    return [
      'Age',
      'Department',
      'MonthlyIncome',
      'OverTime',
      'TotalWorkingYears',
      'YearsAtCompany',
    ];
  }, [model, dataset]);

  if (!model) return null;

  const isNumericFeature = (feat) => {
    const meta = columnMetaMap[feat];
    const colType = (meta?.type || '').toLowerCase();
    if (
      colType.includes('num') ||
      colType.includes('int') ||
      colType.includes('float')
    ) {
      return true;
    }
    if (
      colType.includes('cat') ||
      colType.includes('str') ||
      colType.includes('text') ||
      colType.includes('obj') ||
      colType.includes('bool') ||
      PRESET_CATEGORY_OPTIONS[feat]
    ) {
      return false;
    }
    if (typeof meta?.sample === 'number') return true;
    if (typeof meta?.sample === 'string') return false;
    return true;
  };

  // Pre-fill with sample values from dataset preview/metadata or realistic defaults
  const handleFillSample = () => {
    const sample = {};
    const sampleRow = dataset?.previewRows?.[0] || {};

    features.forEach((feat) => {
      const metaSample = columnMetaMap[feat]?.sample;
      if (sampleRow[feat] !== undefined && sampleRow[feat] !== null) {
        sample[feat] = sampleRow[feat];
      } else if (metaSample !== undefined && metaSample !== null) {
        sample[feat] = metaSample;
      } else if (PRESET_CATEGORY_OPTIONS[feat]) {
        sample[feat] = PRESET_CATEGORY_OPTIONS[feat][0];
      } else if (!isNumericFeature(feat)) {
        sample[feat] = 'Sample';
      } else {
        const lower = feat.toLowerCase();
        if (lower.includes('income') || lower.includes('salary')) sample[feat] = 5200;
        else if (lower.includes('age')) sample[feat] = 38;
        else if (lower.includes('score')) sample[feat] = 78;
        else if (lower.includes('rate')) sample[feat] = 120;
        else sample[feat] = 5;
      }
    });

    setFormData(sample);
    setValidationErrors({});
  };

  const handleInputChange = (feat, val) => {
    setFormData((prev) => ({ ...prev, [feat]: val }));
    if (validationErrors[feat]) {
      setValidationErrors((prev) => {
        const copy = { ...prev };
        delete copy[feat];
        return copy;
      });
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const payload = {};

    features.forEach((feat) => {
      const raw = formData[feat];
      if (raw !== undefined && raw !== null && String(raw).trim() !== '') {
        if (isNumericFeature(feat)) {
          const num = Number(raw);
          payload[feat] = Number.isNaN(num) ? raw : num;
        } else {
          payload[feat] = raw;
        }
      }
    });

    onPredict(payload);
  };

  const handleReset = () => {
    setFormData({});
    setValidationErrors({});
  };

  const filledCount = features.filter(
    (f) => formData[f] !== undefined && formData[f] !== null && String(formData[f]).trim() !== ''
  ).length;

  const visibleFeatures = useMemo(() => {
    const term = featureSearch.trim().toLowerCase();
    if (!term) return features;
    return features.filter((f) => f.toLowerCase().includes(term));
  }, [features, featureSearch]);

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      {/* Top Action & Progress Bar */}
      <div className="rounded-xl border border-[#2E3F66] bg-[#10172A]/60 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5 text-xs">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-purple-600/15 border border-purple-500/40 text-purple-300 font-semibold">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span className="font-mono">{filledCount}/{features.length}</span>
            <span>filled</span>
          </span>
          <span className="text-slate-400 text-[11px]">
            Blank fields auto-impute using training medians/modes
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {features.length > 6 && (
            <div className="relative w-40">
              <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
              <input
                type="text"
                value={featureSearch}
                onChange={(e) => setFeatureSearch(e.target.value)}
                placeholder="Find feature..."
                className="neu-input w-full pl-8 pr-6 py-1 text-[11px]"
              />
              {featureSearch && (
                <button
                  type="button"
                  onClick={() => setFeatureSearch('')}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
                  title="Clear filter"
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>
          )}

          <button
            type="button"
            onClick={handleFillSample}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-purple-600/15 hover:bg-purple-600/25 text-purple-300 border border-purple-500/45 hover:border-purple-400 transition-colors"
          >
            <Sparkles className="w-3.5 h-3.5 text-purple-400" />
            <span>Fill Sample Data</span>
          </button>

          <button
            type="button"
            onClick={handleReset}
            disabled={filledCount === 0}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold rounded-lg bg-[#10172A] hover:bg-[#18223B] border border-[#334670] hover:border-purple-500/50 text-slate-300 disabled:opacity-40 transition-colors"
            title="Clear all inputs"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Reset</span>
          </button>
        </div>
      </div>

      {/* Grid of Card-Framed Input Fields */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 max-h-[400px] overflow-y-auto pr-1">
        {visibleFeatures.map((feat) => {
          const hasError = !!validationErrors[feat];
          const numeric = isNumericFeature(feat);
          const currentVal = formData[feat];
          const isFilled = currentVal !== undefined && currentVal !== null && String(currentVal).trim() !== '';
          const metaSample =
            dataset?.previewRows?.[0]?.[feat] ?? columnMetaMap[feat]?.sample;
          const presetOptions = PRESET_CATEGORY_OPTIONS[feat];
          const usePresetSelect =
            presetOptions &&
            (metaSample === undefined ||
              metaSample === null ||
              presetOptions.includes(String(metaSample)));

          return (
            <div
              key={feat}
              className={`rounded-xl border p-3 flex flex-col gap-2 transition-colors ${
                hasError
                  ? 'border-rose-500/65 bg-rose-500/5'
                  : isFilled
                    ? 'border-purple-500/55 bg-purple-500/5'
                    : 'border-[#2E3F66] bg-[#10172A]/60 hover:border-[#455C91]'
              }`}
            >
              <label className="text-xs font-semibold text-slate-200 flex items-center justify-between gap-2">
                <span className="truncate flex items-center gap-1.5" title={feat}>
                  {isFilled && <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0" />}
                  <span className="truncate">{feat}</span>
                </span>
                <span
                  className={`px-1.5 py-0.5 rounded text-[9px] font-mono border shrink-0 ${
                    numeric
                      ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
                      : 'bg-purple-500/10 border-purple-500/30 text-purple-300'
                  }`}
                >
                  {numeric ? '123' : 'Aa'}
                </span>
              </label>

              {usePresetSelect ? (
                <select
                  value={currentVal || ''}
                  onChange={(e) => handleInputChange(feat, e.target.value)}
                  className={`neu-input w-full py-1.5 text-xs ${hasError ? 'border-rose-500' : ''}`}
                >
                  <option value="">Select option (optional)</option>
                  {presetOptions.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              ) : numeric ? (
                <input
                  type="number"
                  step="any"
                  value={currentVal !== undefined ? currentVal : ''}
                  onChange={(e) => handleInputChange(feat, e.target.value)}
                  placeholder={
                    metaSample !== undefined && metaSample !== null
                      ? `e.g. ${metaSample}`
                      : `e.g. ${feat.toLowerCase().includes('income') ? '5000' : '25'}`
                  }
                  className={`neu-input w-full py-1.5 text-xs font-mono ${hasError ? 'border-rose-500' : ''}`}
                />
              ) : (
                <input
                  type="text"
                  value={currentVal !== undefined ? currentVal : ''}
                  onChange={(e) => handleInputChange(feat, e.target.value)}
                  placeholder={
                    metaSample !== undefined && metaSample !== null
                      ? `e.g. ${metaSample}`
                      : 'Enter value'
                  }
                  className={`neu-input w-full py-1.5 text-xs ${hasError ? 'border-rose-500' : ''}`}
                />
              )}
            </div>
          );
        })}
      </div>

      {/* Submit Footer */}
      <div className="pt-3.5 border-t border-[#2E3F66] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <span className="text-[11px] text-slate-400">
          {filledCount > 0 ? (
            <>
              <strong className="text-slate-200">{filledCount}</strong> provided &bull;{' '}
              <strong className="text-slate-200">{features.length - filledCount}</strong> auto-imputed
            </>
          ) : (
            'Leave fields blank to use automatic imputation, or click Fill Sample Data.'
          )}
        </span>

        <Button
          type="submit"
          variant="primary"
          isLoading={isLoading}
          rightIcon={Play}
          className="w-full sm:w-auto px-6 shadow-lg shadow-purple-600/25"
        >
          Generate Prediction
        </Button>
      </div>
    </form>
  );
};

export default PredictionForm;
