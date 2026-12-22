import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Upload, CheckCircle2, FileText, ArrowLeft, ArrowRight, Sparkles, Database, Loader2 } from 'lucide-react';
import { useDataset } from '../context/DatasetContext';
import { parseCSVPreview } from '../utils/validators';
import { STARTER_DATASETS } from '../utils/starterDatasets';
import PageHeader from '../components/layout/PageHeader';
import FileUpload from '../components/datasets/FileUpload';
import DatasetPreview from '../components/datasets/DatasetPreview';
import Button from '../components/common/Button';
import Badge from '../components/common/Badge';
import ErrorSolutionBanner from '../components/common/ErrorSolutionBanner';

export const UploadDataset = () => {
  const navigate = useNavigate();
  const { addDataset, setSelectedDatasetId } = useDataset();
  const [parsedDataset, setParsedDataset] = useState(null);
  const [isSaved, setIsSaved] = useState(false);
  const [loadingStarterId, setLoadingStarterId] = useState(null);
  const [showAllStarters, setShowAllStarters] = useState(false);
  const [uploadError, setUploadError] = useState(null);

  const handleDatasetParsed = async (datasetInfo) => {
    setUploadError(null);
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
      setUploadError(err?.message || 'Dataset upload failed. Please check your CSV file.');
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

      {uploadError && (
        <ErrorSolutionBanner
          error={uploadError}
          context="upload"
          onDismiss={() => setUploadError(null)}
        />
      )}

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
              <div className="flex items-center gap-2">
                {STARTER_DATASETS.length > 3 && (
                  <button
                    type="button"
                    onClick={() => setShowAllStarters((prev) => !prev)}
                    className="px-2.5 py-1 rounded-lg border border-purple-500/35 bg-purple-500/10 hover:bg-purple-500/20 text-purple-300 text-[11px] font-semibold transition-colors"
                  >
                    {showAllStarters ? 'Show Less' : `More Datasets (+${STARTER_DATASETS.length - 3})`}
                  </button>
                )}
                <Badge variant="purple" size="xs">Instant Demo Ready</Badge>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {(showAllStarters ? STARTER_DATASETS : STARTER_DATASETS.slice(0, 3)).map((starter) => {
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
