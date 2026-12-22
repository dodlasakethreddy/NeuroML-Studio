import React, { useState, useMemo, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Cpu,
  Zap,
  Download,
  History,
  Activity,
  Upload,
  FileSpreadsheet,
  Table2,
  UserCheck,
  CheckCircle2,
  X,
  Trash2,
  Code2,
  Copy,
  Check,
  Sliders,
  AlertTriangle,
  ShieldCheck,
} from 'lucide-react';
import { useDataset } from '../context/DatasetContext';
import predictionService from '../services/predictionService';
import PageHeader from '../components/layout/PageHeader';
import PredictionForm from '../components/models/PredictionForm';
import ModelSelector from '../components/models/ModelSelector';
import Button from '../components/common/Button';
import Badge from '../components/common/Badge';
import ErrorSolutionBanner from '../components/common/ErrorSolutionBanner';
import { sortModelsByRank } from '../utils/formatters';

export const Predictions = () => {
  const navigate = useNavigate();
  const {
    datasets,
    models,
    selectedModel,
    setSelectedModelId,
    selectedDataset,
    predictions,
    makePrediction,
    makeBatchPrediction,
    deletePrediction,
    addToast,
  } = useDataset();

  const [mode, setMode] = useState('single'); // 'single' | 'batch'
  const [isPredicting, setIsPredicting] = useState(false);
  const [predictionError, setPredictionError] = useState(null);
  const [whatIfValues, setWhatIfValues] = useState({});
  const [latestPrediction, setLatestPrediction] = useState(predictions[0] || null);
  const [snippetTab, setSnippetTab] = useState('curl'); // 'curl' | 'python'
  const [copiedSnippet, setCopiedSnippet] = useState(false);

  // Batch CSV state
  const [batchFile, setBatchFile] = useState(null);
  const [batchPreflight, setBatchPreflight] = useState(null);
  const [isBatchPredicting, setIsBatchPredicting] = useState(false);
  const [batchResult, setBatchResult] = useState(null);
  const [deletingId, setDeletingId] = useState(null);
  const batchInputRef = useRef(null);

  const rankedModels = useMemo(() => sortModelsByRank(models), [models]);

  if (!models || models.length === 0) {
    return (
      <div className="text-center py-16 neu-card p-8 max-w-md mx-auto">
        <Cpu className="w-12 h-12 text-slate-500 mx-auto mb-3" />
        <h3 className="text-lg font-bold text-white">No Trained Models Available</h3>
        <p className="text-xs text-slate-400 mt-1 mb-4">
          You must train or save at least one machine learning model before generating predictions.
        </p>
        <Button variant="primary" onClick={() => navigate('/model-training')}>
          Train Models Now
        </Button>
      </div>
    );
  }

  const activeModel = selectedModel || rankedModels[0];
  const activeDataset =
    datasets.find((d) => d.id === activeModel?.datasetId) || selectedDataset;

  useEffect(() => {
    if (!batchFile || !activeModel) {
      setBatchPreflight(null);
      return;
    }
    let cancelled = false;
    batchFile
      .text()
      .then((text) => {
        if (cancelled) return;
        const lines = text.split(/\r?\n/).filter((l) => l.trim().length > 0);
        if (lines.length === 0) {
          setBatchPreflight({
            error: 'The selected CSV file is empty.',
            matched: [],
            missing: activeModel.features || [],
            extra: [],
            rowCount: 0,
          });
          return;
        }
        // Parse header row respecting quotes
        const headerLine = lines[0];
        const headers = [];
        let cur = '';
        let inQuotes = false;
        for (let i = 0; i < headerLine.length; i += 1) {
          const ch = headerLine[i];
          if (ch === '"') {
            inQuotes = !inQuotes;
          } else if (ch === ',' && !inQuotes) {
            headers.push(cur.trim());
            cur = '';
          } else {
            cur += ch;
          }
        }
        headers.push(cur.trim());
        const cleanHeaders = headers.filter(Boolean);
        const headerSet = new Set(cleanHeaders);
        const required = activeModel.features || [];
        const requiredSet = new Set(required);

        const matched = required.filter((f) => headerSet.has(f));
        const missing = required.filter((f) => !headerSet.has(f));
        const extra = cleanHeaders.filter((h) => !requiredSet.has(h));
        const rowCount = Math.max(0, lines.length - 1);

        setBatchPreflight({ matched, missing, extra, rowCount, error: null });
      })
      .catch(() => {
        if (!cancelled) setBatchPreflight(null);
      });
    return () => {
      cancelled = true;
    };
  }, [batchFile, activeModel?.id]);

  const apiBaseUrl =
    import.meta.env.VITE_API_BASE_URL || 'https://neuroml-studio-backend.onrender.com';

  const samplePayloadObj = useMemo(() => {
    const firstRow = activeDataset?.previewRows?.[0] || {};
    const inputs = {};
    (activeModel?.features || []).forEach((feat) => {
      const val = firstRow[feat];
      inputs[feat] = val !== undefined && val !== null && val !== '' ? val : 0;
    });
    return { inputs };
  }, [activeModel?.features, activeDataset?.previewRows]);

  const apiSnippet = useMemo(() => {
    const endpoint = `${apiBaseUrl}/api/predictions/${activeModel?.id}`;
    const jsonPretty = JSON.stringify(samplePayloadObj, null, 2);
    if (snippetTab === 'python') {
      return `import requests

url = "${endpoint}"
headers = {"Authorization": "Bearer <YOUR_JWT_TOKEN>"}
payload = ${jsonPretty}

resp = requests.post(url, json=payload, headers=headers, timeout=30)
print(resp.json())`;
    }
    return `curl -X POST "${endpoint}" \\
  -H "Content-Type: application/json" \\
  -H "Authorization: Bearer <YOUR_JWT_TOKEN>" \\
  -d '${JSON.stringify(samplePayloadObj)}'`;
  }, [apiBaseUrl, activeModel?.id, samplePayloadObj, snippetTab]);

  const handleCopySnippet = () => {
    navigator.clipboard?.writeText(apiSnippet);
    setCopiedSnippet(true);
    setTimeout(() => setCopiedSnippet(false), 1800);
  };

  const handlePredictSubmit = async (formData) => {
    setIsPredicting(true);
    setPredictionError(null);
    try {
      const result = await makePrediction(activeModel, formData);
      setLatestPrediction(result);
      setWhatIfValues(result?.inputs || formData || {});
    } catch (err) {
      console.error(err);
      setPredictionError(err?.message || 'Prediction failed. Please check your input values.');
    } finally {
      setIsPredicting(false);
    }
  };

  const handleBatchRun = async () => {
    if (!batchFile) {
      addToast({ type: 'warning', message: 'Please select a CSV file first.' });
      return;
    }
    setIsBatchPredicting(true);
    setPredictionError(null);
    try {
      const res = await makeBatchPrediction(activeModel, batchFile);
      setBatchResult(res);
    } catch (err) {
      console.error(err);
      setPredictionError(err?.message || 'Batch CSV prediction failed. Please check your file.');
    } finally {
      setIsBatchPredicting(false);
    }
  };

  const handleDownloadTemplate = () => {
    const features = activeModel?.features || [];
    if (features.length === 0) {
      addToast({ type: 'warning', message: 'No feature schema found for this model.' });
      return;
    }
    const escapeCell = (val) => {
      const str = val === null || val === undefined ? '' : String(val);
      return str.includes(',') || str.includes('"') ? `"${str.replace(/"/g, '""')}"` : str;
    };

    const headerLine = features.map(escapeCell).join(',');
    const sampleRows = (activeDataset?.previewRows || []).slice(0, 5);
    const dataLines =
      sampleRows.length > 0
        ? sampleRows.map((row) => features.map((f) => escapeCell(row[f])).join(','))
        : [features.map(() => '').join(',')];

    const csvText = [headerLine, ...dataLines].join('\n');
    const blob = new Blob([csvText], { type: 'text/csv;charset=utf-8;' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `${activeModel.name.replace(/\s+/g, '_').toLowerCase()}_template.csv`);
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
  };

  const handleDownloadScoredCsv = () => {
    if (!batchResult?.csv_content) return;
    const blob = new Blob([batchResult.csv_content], { type: 'text/csv;charset=utf-8;' });
    const url = window.URL.createObjectURL(blob);
    const baseName = (batchResult.filename || 'batch').replace(/\.csv$/i, '');
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `${baseName}_predictions.csv`);
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
  };

  const handleExportJSON = () => {
    const dataStr =
      'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(predictions, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', dataStr);
    downloadAnchor.setAttribute('download', `neuroml_predictions_${Date.now()}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Header */}
      <PageHeader
        title="Inference & Prediction Studio"
        subtitle="Score single records in real time or upload a CSV file for bulk batch predictions."
        badge={<Badge variant="green" size="sm">Live &amp; Batch Scoring</Badge>}
        actions={
          <div className="flex flex-wrap items-center gap-3">
            {/* Single vs Batch Mode Switch */}
            <div className="flex items-center gap-1 bg-[#0D1323] p-1 rounded-xl border border-[#334670]">
              <button
                type="button"
                onClick={() => setMode('single')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold transition-all ${
                  mode === 'single'
                    ? 'bg-purple-600 border-purple-400/50 text-white shadow-sm'
                    : 'border-transparent text-slate-400 hover:text-white'
                }`}
              >
                <UserCheck className="w-3.5 h-3.5" />
                <span>Single Row</span>
              </button>
              <button
                type="button"
                onClick={() => setMode('batch')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold transition-all ${
                  mode === 'batch'
                    ? 'bg-purple-600 border-purple-400/50 text-white shadow-sm'
                    : 'border-transparent text-slate-400 hover:text-white'
                }`}
              >
                <Table2 className="w-3.5 h-3.5" />
                <span>Batch CSV</span>
              </button>
            </div>

            {/* Active Model Selector */}
            <ModelSelector
              models={rankedModels}
              selectedModel={activeModel}
              onSelect={(id) => {
                setSelectedModelId(id);
                setBatchResult(null);
                setPredictionError(null);
              }}
            />
          </div>
        }
      />

      {predictionError && (
        <ErrorSolutionBanner
          error={predictionError}
          context="prediction"
          onDismiss={() => setPredictionError(null)}
        />
      )}

      {mode === 'single' ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left 2 Cols: Form Input Panel */}
          <div className="lg:col-span-2 neu-card p-5 flex flex-col gap-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#2E3F66]">
              <div>
                <h3 className="font-bold text-white text-sm">Feature Input Payload</h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Model: <strong className="text-purple-400">{activeModel.name}</strong> • Target:{' '}
                  <span className="text-amber-400 font-semibold">
                    {activeModel.target || activeDataset?.target || 'N/A'}
                  </span>
                </p>
              </div>
              <Badge variant={activeModel.problemType === 'Classification' ? 'purple' : 'blue'} size="xs">
                {activeModel.problemType}
              </Badge>
            </div>

            <PredictionForm
              model={activeModel}
              dataset={activeDataset}
              onPredict={handlePredictSubmit}
              isLoading={isPredicting}
            />

            {/* Live API Integration Snippet */}
            <div className="mt-2 pt-4 border-t border-[#2E3F66] flex flex-col gap-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Code2 className="w-4 h-4 text-purple-400" />
                  <span className="text-xs font-bold text-white">Live API Integration Snippet</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <div className="flex items-center gap-1 bg-[#0D1323] p-0.5 rounded-lg border border-[#334670] text-[11px]">
                    <button
                      type="button"
                      onClick={() => setSnippetTab('curl')}
                      className={`px-2.5 py-1 rounded-md border font-semibold transition-colors ${
                        snippetTab === 'curl'
                          ? 'bg-purple-600 border-purple-400/50 text-white'
                          : 'border-transparent text-slate-400 hover:text-white'
                      }`}
                    >
                      cURL
                    </button>
                    <button
                      type="button"
                      onClick={() => setSnippetTab('python')}
                      className={`px-2.5 py-1 rounded-md border font-semibold transition-colors ${
                        snippetTab === 'python'
                          ? 'bg-purple-600 border-purple-400/50 text-white'
                          : 'border-transparent text-slate-400 hover:text-white'
                      }`}
                    >
                      Python
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={handleCopySnippet}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#0D1323] hover:bg-[#18223B] border border-[#334670] hover:border-purple-500/50 text-[11px] font-semibold text-slate-300 transition-colors"
                  >
                    {copiedSnippet ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                        <span className="text-emerald-400">Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Copy</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
              <pre className="p-3.5 rounded-xl bg-[#090E1A] border border-[#2E3F66] text-[11px] font-mono text-slate-200 overflow-x-auto leading-relaxed">
                {apiSnippet}
              </pre>
            </div>
          </div>

          {/* Right Col: Prediction Result Showcase */}
          <div className="flex flex-col gap-5">
            <div className="neu-card p-5 bg-gradient-to-br from-[#161F36] via-[#131B2E] to-[#0D1323] border border-purple-500/45 flex flex-col justify-between shadow-xl">
              <div>
                <div className="flex items-center justify-between pb-3 border-b border-[#2E3F66] mb-4">
                  <div className="flex items-center gap-2">
                    <Zap className="w-4 h-4 text-emerald-400" />
                    <h3 className="font-bold text-white text-sm">Prediction Output</h3>
                  </div>
                  {latestPrediction && (
                    <span className="text-[10px] text-slate-400 font-mono">
                      {latestPrediction.latency || latestPrediction.latency_ms || '—'}
                    </span>
                  )}
                </div>

                {latestPrediction ? (
                  <div className="flex flex-col gap-4">
                    <div className="p-4 rounded-xl bg-[#10172A]/80 border border-[#334670] text-center">
                      <span className="text-xs text-slate-400 font-medium uppercase tracking-wider block mb-1">
                        Predicted Outcome
                      </span>
                      <div className="text-2xl font-black text-white tracking-tight leading-snug">
                        {latestPrediction.prediction}
                      </div>
                    </div>

                    {latestPrediction.confidence !== null && latestPrediction.confidence !== undefined && (
                      <div className="p-3.5 rounded-xl bg-[#10172A]/60 border border-[#2E3F66]">
                        <div className="flex items-center justify-between text-xs mb-1.5">
                          <span className="text-slate-400 font-medium">Model Confidence</span>
                          <span className="font-bold text-emerald-400 font-mono">
                            {(latestPrediction.confidence * 100).toFixed(1)}%
                          </span>
                        </div>
                        <div className="w-full h-2 rounded-full bg-slate-800 border border-[#2E3F66] overflow-hidden">
                          <div
                            className="h-full bg-gradient-to-r from-purple-500 to-emerald-400 transition-all duration-500"
                            style={{ width: `${latestPrediction.confidence * 100}%` }}
                          />
                        </div>
                      </div>
                    )}

                    {latestPrediction.probabilities && latestPrediction.probabilities.length > 0 && (
                      <div className="space-y-2">
                        <span className="text-xs font-semibold text-slate-300">Class Probabilities:</span>
                        {latestPrediction.probabilities.map((prob, idx) => (
                          <div
                            key={idx}
                            className="flex items-center justify-between text-xs p-2 rounded-lg bg-[#10172A] border border-[#2E3F66]"
                          >
                            <span className="text-slate-300">{prob.label}</span>
                            <span className="font-mono text-purple-300 font-bold">{prob.percent}</span>
                          </div>
                        ))}
                      </div>
                    )}

                    {Array.isArray(latestPrediction.explanation) && latestPrediction.explanation.length > 0 && (
                      <div className="space-y-2 pt-2 border-t border-[#2E3F66]">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-semibold text-slate-300">Why This Prediction?</span>
                          <span className="text-[10px] text-slate-400">
                            {latestPrediction.explanation[0]?.direction === 'driver'
                              ? 'Top Model Drivers'
                              : 'Local Feature Impact'}
                          </span>
                        </div>
                        <div className="space-y-1.5">
                          {latestPrediction.explanation.map((item, idx) => {
                            const isPos = item.direction === 'positive';
                            const isNeg = item.direction === 'negative';
                            const barColor = isPos
                              ? 'bg-emerald-500'
                              : isNeg
                              ? 'bg-rose-500'
                              : 'bg-purple-500';
                            const badgeClass = isPos
                              ? 'text-emerald-400'
                              : isNeg
                              ? 'text-rose-400'
                              : 'text-purple-400';
                            return (
                              <div
                                key={`${item.feature}-${idx}`}
                                className="p-2 rounded-lg bg-[#10172A] border border-[#2E3F66] space-y-1"
                              >
                                <div className="flex items-center justify-between gap-2 text-[11px]">
                                  <div className="truncate">
                                    <span className="font-semibold text-slate-200">{item.feature}</span>
                                    <span className="text-slate-400 ml-1.5 font-mono">= {item.value}</span>
                                  </div>
                                  <span className={`font-mono font-bold shrink-0 ${badgeClass}`}>
                                    {isPos ? '+' : isNeg ? '-' : ''}
                                    {item.percent}%
                                  </span>
                                </div>
                                <div className="w-full h-1.5 rounded-full bg-slate-800 overflow-hidden">
                                  <div
                                    className={`h-full rounded-full ${barColor}`}
                                    style={{ width: `${Math.min(100, Math.max(4, Number(item.percent) || 0))}%` }}
                                  />
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {(() => {
                      const baseInputs = latestPrediction?.inputs || {};
                      const currentInputs = Object.keys(whatIfValues).length > 0 ? whatIfValues : baseInputs;
                      const numericEntries = Object.entries(currentInputs)
                        .filter(([, v]) => v !== '' && v !== null && v !== undefined && !Number.isNaN(Number(v)))
                        .slice(0, 3);
                      if (numericEntries.length === 0) return null;

                      return (
                        <div className="space-y-2.5 pt-2 border-t border-[#2E3F66]">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                              <Sliders className="w-3.5 h-3.5 text-purple-400" />
                              <span>What-If Simulator</span>
                            </span>
                            <button
                              type="button"
                              disabled={isPredicting}
                              onClick={() => handlePredictSubmit(currentInputs)}
                              className="px-2.5 py-1 rounded-lg bg-purple-600 hover:bg-purple-500 disabled:opacity-50 text-white text-[10px] font-bold transition-colors"
                            >
                              {isPredicting ? 'Simulating...' : 'Simulate'}
                            </button>
                          </div>
                          <div className="space-y-2">
                            {numericEntries.map(([key, val]) => {
                              const num = Number(val);
                              const baseNum = Number(baseInputs[key] ?? num);
                              const absBase = Math.max(Math.abs(baseNum), 10);
                              const minVal = baseNum >= 0 ? 0 : Math.floor(baseNum - absBase);
                              const maxVal = Math.ceil(baseNum + absBase * 1.5);
                              const stepVal = absBase >= 100 ? 1 : 0.1;
                              return (
                                <div key={key} className="p-2 rounded-lg bg-[#10172A] border border-[#2E3F66]">
                                  <div className="flex items-center justify-between text-[11px] mb-1">
                                    <span className="text-slate-300 font-medium truncate">{key}</span>
                                    <span className="font-mono text-purple-300 font-bold">{num}</span>
                                  </div>
                                  <input
                                    type="range"
                                    min={minVal}
                                    max={maxVal}
                                    step={stepVal}
                                    value={num}
                                    onChange={(e) =>
                                      setWhatIfValues((prev) => ({
                                        ...(Object.keys(prev).length > 0 ? prev : baseInputs),
                                        [key]: Number(e.target.value),
                                      }))
                                    }
                                    className="w-full accent-purple-500 cursor-pointer h-1.5"
                                  />
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })()}

                    <div className="text-[11px] text-slate-400 pt-2 border-t border-[#2E3F66] space-y-1">
                      <div className="flex justify-between gap-2">
                        <span>Evaluated Model:</span>
                        <strong className="text-slate-200 truncate">
                          {latestPrediction.modelName || latestPrediction.model_name || activeModel.name}
                        </strong>
                      </div>
                      <div className="flex justify-between">
                        <span>Timestamp:</span>
                        <span className="font-mono text-slate-300">{latestPrediction.timestamp}</span>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="py-12 text-center text-slate-400 flex flex-col items-center">
                    <Activity className="w-10 h-10 text-slate-600 mb-2" />
                    <p className="text-xs">
                      Fill out the feature form and click &quot;Generate Prediction&quot; to view inferences.
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      ) : (
        /* BATCH CSV PREDICTION WORKSPACE */
        <div className="flex flex-col gap-6">
          <div className="neu-card p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#2E3F66]">
              <div>
                <h3 className="font-bold text-white text-sm flex items-center gap-2">
                  <Table2 className="w-4 h-4 text-purple-400" />
                  <span>Bulk CSV Scoring Pipeline</span>
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Upload a CSV with all required input columns for{' '}
                  <strong className="text-purple-400">{activeModel.name}</strong> and download predictions for every row.
                </p>
              </div>

              <Button
                variant="outline"
                size="sm"
                leftIcon={Download}
                onClick={handleDownloadTemplate}
              >
                Download CSV Template
              </Button>
            </div>

            {/* Required Feature Columns Chips */}
            <div>
              <div className="text-[11px] font-semibold text-slate-400 mb-2">
                Required CSV Columns ({activeModel.features?.length || 0}):
              </div>
              <div className="flex flex-wrap gap-1.5">
                {(activeModel.features || []).map((feat) => {
                  const isPresent = batchPreflight?.matched?.includes(feat);
                  const isMissing = batchPreflight?.missing?.includes(feat);
                  return (
                    <span
                      key={feat}
                      className={`px-2 py-0.5 rounded-md border text-[11px] font-mono ${
                        isMissing
                          ? 'bg-rose-500/15 border-rose-500/45 text-rose-300 font-semibold'
                          : isPresent
                          ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                          : 'bg-[#0D1323] border-[#334670] text-slate-300'
                      }`}
                    >
                      {feat}
                    </span>
                  );
                })}
              </div>
            </div>

            {/* File Dropzone / Picker */}
            <div
              onClick={() => !batchFile && batchInputRef.current?.click()}
              className={`border-2 border-dashed rounded-2xl p-6 text-center transition-all ${
                batchFile
                  ? 'border-emerald-500/50 bg-emerald-500/5'
                  : 'border-[#374B75] hover:border-purple-400/70 bg-[#0D1323]/60 cursor-pointer'
              }`}
            >
              <input
                ref={batchInputRef}
                type="file"
                accept=".csv,text/csv"
                onChange={(e) => {
                  const picked = e.target.files?.[0];
                  if (picked) {
                    setBatchFile(picked);
                    setBatchResult(null);
                  }
                }}
                className="hidden"
              />

              {!batchFile ? (
                <div className="flex flex-col items-center gap-2.5">
                  <div className="w-12 h-12 rounded-xl bg-purple-500/10 border border-purple-500/30 flex items-center justify-center text-purple-400">
                    <Upload className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-white">Select CSV File for Batch Scoring</p>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Supports up to 50,000 rows (max 25 MB). Missing feature values are imputed automatically.
                    </p>
                  </div>
                  <Button
                    variant="secondary"
                    size="xs"
                    onClick={(e) => {
                      e.stopPropagation();
                      batchInputRef.current?.click();
                    }}
                  >
                    Browse CSV File
                  </Button>
                </div>
              ) : (
                <div className="flex flex-col sm:flex-row items-center justify-between gap-4 max-w-2xl mx-auto">
                  <div className="flex items-center gap-3 text-left">
                    <FileSpreadsheet className="w-8 h-8 text-emerald-400 shrink-0" />
                    <div>
                      <div className="text-sm font-bold text-white">{batchFile.name}</div>
                      <div className="text-xs text-slate-400">
                        {(batchFile.size / 1024).toFixed(1)} KB • Ready to predict
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setBatchFile(null);
                        setBatchPreflight(null);
                        setBatchResult(null);
                        if (batchInputRef.current) batchInputRef.current.value = '';
                      }}
                      className="p-2 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 transition-colors"
                      title="Remove file"
                    >
                      <X className="w-4 h-4" />
                    </button>
                    <Button
                      variant="primary"
                      size="sm"
                      leftIcon={Zap}
                      isLoading={isBatchPredicting}
                      disabled={Boolean(batchPreflight?.missing?.length > 0 || batchPreflight?.rowCount === 0 || batchPreflight?.error)}
                      onClick={(e) => {
                        e.stopPropagation();
                        handleBatchRun();
                      }}
                    >
                      {isBatchPredicting ? 'Scoring Rows...' : 'Predict All Rows'}
                    </Button>
                  </div>
                </div>
              )}
            </div>

            {/* Pre-Flight Schema Check Card */}
            {batchFile && batchPreflight && (
              <div
                className={`p-4 rounded-xl border text-xs space-y-2.5 ${
                  batchPreflight.error || batchPreflight.missing.length > 0 || batchPreflight.rowCount === 0
                    ? 'bg-rose-500/10 border-rose-500/35'
                    : batchPreflight.rowCount > 50000
                    ? 'bg-amber-500/10 border-amber-500/35'
                    : 'bg-emerald-500/10 border-emerald-500/35'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 font-bold">
                    {batchPreflight.error || batchPreflight.missing.length > 0 || batchPreflight.rowCount === 0 ? (
                      <>
                        <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
                        <span className="text-rose-300">
                          {batchPreflight.error
                            ? batchPreflight.error
                            : batchPreflight.missing.length > 0
                            ? `Schema Mismatch: ${batchPreflight.missing.length} Missing Column(s)`
                            : 'CSV has header only (0 data rows)'}
                        </span>
                      </>
                    ) : (
                      <>
                        <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                        <span className="text-emerald-300">
                          Pre-Flight Check Passed — Ready to Score
                        </span>
                      </>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 font-mono text-[11px]">
                    <span className="px-2 py-0.5 rounded bg-[#0D1323] border border-[#2E3F66] text-slate-300">
                      {batchPreflight.rowCount.toLocaleString()} rows
                    </span>
                    <span className="px-2 py-0.5 rounded bg-[#0D1323] border border-[#2E3F66] text-emerald-300">
                      {batchPreflight.matched.length}/{(activeModel.features || []).length} features matched
                    </span>
                    {batchPreflight.extra.length > 0 && (
                      <span className="px-2 py-0.5 rounded bg-[#0D1323] border border-[#2E3F66] text-slate-400">
                        +{batchPreflight.extra.length} extra col(s)
                      </span>
                    )}
                  </div>
                </div>

                {batchPreflight.missing.length > 0 && (
                  <p className="text-slate-300 leading-relaxed">
                    Missing required feature(s):{' '}
                    <span className="font-mono text-rose-300 font-semibold">
                      {batchPreflight.missing.join(', ')}
                    </span>
                    . Click <strong className="text-white">Download CSV Template</strong> above to get the exact headers.
                  </p>
                )}

                {batchPreflight.rowCount > 50000 && (
                  <p className="text-amber-300">
                    Warning: CSV has {batchPreflight.rowCount.toLocaleString()} rows (batch limit is 50,000 rows).
                  </p>
                )}
              </div>
            )}
          </div>

          {/* Batch Results Display */}
          {batchResult && (
            <div className="neu-card p-6 space-y-5 animate-in fade-in duration-200">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#2E3F66]">
                <div className="flex items-center gap-2.5">
                  <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                  <div>
                    <h3 className="font-bold text-white text-sm">
                      Batch Scoring Complete ({batchResult.total_rows.toLocaleString()} rows)
                    </h3>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Scored in <span className="font-mono text-emerald-400">{batchResult.latency_ms}</span> • Added column{' '}
                      <code className="text-purple-300">{batchResult.prediction_column}</code>
                    </p>
                  </div>
                </div>

                <Button
                  variant="primary"
                  size="sm"
                  leftIcon={Download}
                  onClick={handleDownloadScoredCsv}
                >
                  Download Scored CSV
                </Button>
              </div>

              {/* Summary Strip */}
              <div className="flex flex-wrap items-center gap-2.5">
                {batchResult.summary?.class_distribution ? (
                  <>
                    {batchResult.summary.class_distribution.map((item) => (
                      <div
                        key={item.label}
                        className="px-3 py-2 rounded-xl bg-[#0D1323] border border-[#2E3F66] text-xs flex items-center gap-2"
                      >
                        <span className="font-bold text-white">{item.label}:</span>
                        <span className="font-mono text-purple-300 font-semibold">
                          {item.count} ({item.percent}%)
                        </span>
                      </div>
                    ))}
                    {batchResult.summary.avg_confidence != null && (
                      <div className="px-3 py-2 rounded-xl bg-emerald-500/10 border border-emerald-500/40 text-xs flex items-center gap-2">
                        <span className="text-emerald-300 font-semibold">Avg Confidence:</span>
                        <span className="font-mono font-bold text-emerald-300">
                          {batchResult.summary.avg_confidence}%
                        </span>
                      </div>
                    )}
                  </>
                ) : (
                  <>
                    <div className="px-3 py-2 rounded-xl bg-[#0D1323] border border-[#2E3F66] text-xs">
                      Min: <strong className="font-mono text-white">{batchResult.summary?.min}</strong>
                    </div>
                    <div className="px-3 py-2 rounded-xl bg-[#0D1323] border border-[#2E3F66] text-xs">
                      Mean: <strong className="font-mono text-purple-300">{batchResult.summary?.mean}</strong>
                    </div>
                    <div className="px-3 py-2 rounded-xl bg-[#0D1323] border border-[#2E3F66] text-xs">
                      Max: <strong className="font-mono text-emerald-300">{batchResult.summary?.max}</strong>
                    </div>
                  </>
                )}
              </div>

              {/* Visual Distribution Breakdown Bar */}
              {batchResult.summary?.class_distribution?.length > 0 && (
                <div className="p-3.5 rounded-xl bg-[#0D1323] border border-[#2E3F66] space-y-2">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-semibold text-slate-300">Predicted Class Breakdown</span>
                    <span className="text-slate-400 font-mono">
                      {batchResult.total_rows.toLocaleString()} total rows
                    </span>
                  </div>
                  <div className="w-full h-3 rounded-full bg-slate-800 overflow-hidden flex">
                    {batchResult.summary.class_distribution.map((item, idx) => {
                      const colors = [
                        'bg-purple-500',
                        'bg-emerald-500',
                        'bg-blue-500',
                        'bg-amber-500',
                        'bg-pink-500',
                      ];
                      return (
                        <div
                          key={item.label}
                          title={`${item.label}: ${item.count} (${item.percent}%)`}
                          className={`h-full ${colors[idx % colors.length]} transition-all`}
                          style={{ width: `${Math.max(2, Number(item.percent) || 0)}%` }}
                        />
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Preview Table (First 25 Rows) */}
              <div className="rounded-xl border border-[#2E3F66] overflow-hidden">
                <div className="px-4 py-2 bg-[#0D1323] border-b border-[#2E3F66] text-[11px] text-slate-400">
                  Previewing first {batchResult.preview_rows.length} of {batchResult.total_rows} scored rows
                </div>
                <div className="overflow-x-auto max-h-80">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead className="bg-[#0D1323] border-b border-[#2E3F66] text-[10px] uppercase text-slate-400 sticky top-0">
                      <tr>
                        {batchResult.preview_columns.map((col) => {
                          const isPredCol =
                            col === batchResult.prediction_column || col === 'confidence';
                          return (
                            <th
                              key={col}
                              className={`p-2.5 whitespace-nowrap ${
                                isPredCol ? 'text-purple-300 font-bold' : ''
                              }`}
                            >
                              {col}
                            </th>
                          );
                        })}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#1F2A44]/50">
                      {batchResult.preview_rows.map((row, idx) => (
                        <tr key={idx} className="hover:bg-[#18223B]/50">
                          {batchResult.preview_columns.map((col) => {
                            const isPred = col === batchResult.prediction_column;
                            const isConf = col === 'confidence';
                            return (
                              <td
                                key={col}
                                className={`p-2.5 whitespace-nowrap ${
                                  isPred
                                    ? 'font-bold text-purple-300'
                                    : isConf
                                    ? 'font-mono text-emerald-400 font-semibold'
                                    : 'text-slate-300'
                                }`}
                              >
                                {row[col] !== null && row[col] !== undefined ? String(row[col]) : '—'}
                              </td>
                            );
                          })}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Prediction History Table */}
      <div className="neu-card overflow-hidden">
        <div className="p-4 border-b border-[#2E3F66] flex flex-wrap items-center justify-between gap-3 bg-[#10172A]/60">
          <div className="flex items-center gap-2.5">
            <div className="p-1.5 rounded-lg bg-purple-500/15 border border-purple-500/30 text-purple-400">
              <History className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-bold text-white">Prediction History Log</h3>
                <Badge variant="purple" size="xs">{predictions.length} Runs</Badge>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                Past single and batch inference runs saved to PostgreSQL.
              </p>
            </div>
          </div>

          <Button variant="secondary" size="sm" onClick={handleExportJSON} leftIcon={Download}>
            Export JSON
          </Button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead className="bg-[#10172A] border-b border-[#2E3F66] text-slate-400 font-semibold uppercase text-[10px]">
              <tr>
                <th className="p-3.5">Timestamp</th>
                <th className="p-3.5">Model</th>
                <th className="p-3.5">Dataset</th>
                <th className="p-3.5">Prediction Result</th>
                <th className="p-3.5">Confidence</th>
                <th className="p-3.5">Latency</th>
                <th className="p-3.5">Status</th>
                <th className="p-3.5 text-right">CSV / Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#283758] text-slate-200">
              {predictions.length > 0 ? (
                predictions.map((p) => (
                <tr key={p.id} className="hover:bg-[#18223B]/60 transition-colors">
                  <td className="p-3.5 font-mono text-slate-400">{p.timestamp}</td>
                  <td className="p-3.5 font-semibold text-white">{p.modelName || p.model_name || '-'}</td>
                  <td className="p-3.5 text-slate-400">{p.datasetName || p.dataset_name || '-'}</td>
                  <td className="p-3.5 font-bold text-purple-300">
                    {p.prediction ?? p.predicted_result}
                  </td>
                  <td className="p-3.5 font-mono">
                    {p.confidence ? `${(p.confidence * 100).toFixed(1)}%` : '-'}
                  </td>
                  <td className="p-3.5 font-mono text-slate-400">{p.latency || p.latency_ms || '-'}</td>
                  <td className="p-3.5">
                    <Badge variant="green" size="xs">Success</Badge>
                  </td>
                  <td className="p-3.5 text-right">
                    <div className="inline-flex items-center justify-end gap-2">
                      {p.has_batch_csv && p.prediction_id ? (
                        <button
                          type="button"
                          onClick={async () => {
                            try {
                              await predictionService.downloadBatchCsv(p.prediction_id, p.download_filename);
                              addToast({ type: 'success', message: `Downloaded ${p.download_filename || 'batch_predictions.csv'}` });
                            } catch (err) {
                              addToast({ type: 'error', title: 'Download Failed', message: err.message });
                            }
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-purple-600/15 border border-purple-500/35 hover:bg-purple-600/30 text-purple-300 text-[11px] font-semibold transition-colors"
                          title="Download scored CSV from Supabase Storage"
                        >
                          <Download className="w-3 h-3" />
                          <span>CSV</span>
                        </button>
                      ) : (
                        <span className="text-slate-500 text-[11px]">—</span>
                      )}
                      {(p.prediction_id || p.id) && (
                        <button
                          type="button"
                          disabled={deletingId === (p.prediction_id || p.id)}
                          onClick={async () => {
                            const targetId = p.prediction_id || p.id;
                            setDeletingId(targetId);
                            try {
                              await deletePrediction(targetId);
                            } catch {
                              // Toast handled in context
                            } finally {
                              setDeletingId(null);
                            }
                          }}
                          className="inline-flex items-center justify-center p-1.5 rounded-lg bg-rose-500/10 border border-rose-500/30 hover:bg-rose-500/25 text-rose-400 transition-colors disabled:opacity-50"
                          title={p.has_batch_csv ? 'Delete prediction and CSV file' : 'Delete prediction record'}
                          aria-label={p.has_batch_csv ? 'Delete prediction and CSV file' : 'Delete prediction record'}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))
              ) : (
                <tr>
                  <td colSpan={8} className="py-10 text-center text-slate-400">
                    No predictions recorded yet. Run a single or batch prediction above to see history here.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default Predictions;
