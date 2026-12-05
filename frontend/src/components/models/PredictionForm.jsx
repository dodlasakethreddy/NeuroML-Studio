import React, { useState, useEffect, useMemo } from 'react';
import { Play, Sparkles, RotateCcw } from 'lucide-react';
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

  useEffect(() => {
    setFormData({});
    setValidationErrors({});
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

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-5">
      {/* Top action helpers */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs text-slate-400">
          Enter feature values below (blank fields auto-impute) or optionally quick-fill:
        </span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleFillSample}
            className="flex items-center gap-1.5 px-3 py-1 text-xs font-semibold rounded-lg bg-purple-500/10 hover:bg-purple-500/20 text-purple-300 border border-purple-500/30 transition-colors"
          >
            <Sparkles className="w-3.5 h-3.5 text-purple-400" />
            <span>Fill with Sample Data (Optional)</span>
          </button>
          <button
            type="button"
            onClick={handleReset}
            className="p-1 text-slate-400 hover:text-white"
            title="Clear Inputs"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Grid of Dynamic Input Fields */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 max-h-[380px] overflow-y-auto pr-1">
        {features.map((feat) => {
          const hasError = !!validationErrors[feat];
          const numeric = isNumericFeature(feat);
          const metaSample =
            dataset?.previewRows?.[0]?.[feat] ?? columnMetaMap[feat]?.sample;
          const presetOptions = PRESET_CATEGORY_OPTIONS[feat];
          const usePresetSelect =
            presetOptions &&
            (metaSample === undefined ||
              metaSample === null ||
              presetOptions.includes(String(metaSample)));

          return (
            <div key={feat} className="flex flex-col gap-1">
              <label className="text-xs font-semibold text-slate-300 flex items-center justify-between gap-2">
                <span className="truncate" title={feat}>{feat}</span>
                {hasError && (
                  <span className="text-[10px] text-rose-400 font-bold">Required</span>
                )}
              </label>

              {usePresetSelect ? (
                <select
                  value={formData[feat] || ''}
                  onChange={(e) => handleInputChange(feat, e.target.value)}
                  className={`neu-input py-1.5 text-xs ${hasError ? 'border-rose-500' : ''}`}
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
                  value={formData[feat] !== undefined ? formData[feat] : ''}
                  onChange={(e) => handleInputChange(feat, e.target.value)}
                  placeholder={
                    metaSample !== undefined && metaSample !== null
                      ? `e.g. ${metaSample}`
                      : `e.g. ${feat.toLowerCase().includes('income') ? '5000' : '25'}`
                  }
                  className={`neu-input py-1.5 text-xs font-mono ${hasError ? 'border-rose-500' : ''}`}
                />
              ) : (
                <input
                  type="text"
                  value={formData[feat] !== undefined ? formData[feat] : ''}
                  onChange={(e) => handleInputChange(feat, e.target.value)}
                  placeholder={
                    metaSample !== undefined && metaSample !== null
                      ? `e.g. ${metaSample}`
                      : 'Enter value'
                  }
                  className={`neu-input py-1.5 text-xs ${hasError ? 'border-rose-500' : ''}`}
                />
              )}
            </div>
          );
        })}
      </div>

      {/* Submit Button */}
      <div className="pt-3 border-t border-[#27334A] flex items-center justify-end gap-3">
        <Button
          type="submit"
          variant="primary"
          isLoading={isLoading}
          rightIcon={Play}
          className="w-full sm:w-auto px-6"
        >
          Generate Prediction
        </Button>
      </div>
    </form>
  );
};

export default PredictionForm;
