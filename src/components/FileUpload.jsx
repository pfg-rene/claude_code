import { useState } from 'react';
import { Upload, AlertCircle, Loader2 } from 'lucide-react';

export default function FileUpload({ onFileUpload, error, isLoading }) {
  const [isDragging, setIsDragging] = useState(false);

  const handleDragOver = (e) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) {
      onFileUpload({ target: { files: [file] } });
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="max-w-4xl mx-auto">
        <div
          className={`bg-white rounded-lg shadow-lg p-8 transition-colors ${isDragging ? 'ring-2 ring-blue-400 bg-blue-50' : ''}`}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
        >
          <div className="text-center">
            {isLoading ? (
              <>
                <Loader2 className="mx-auto h-12 w-12 text-blue-500 mb-4 animate-spin" />
                <h1 className="text-2xl font-bold mb-2">Processing File...</h1>
                <p className="text-gray-600">Parsing and analyzing your data tape</p>
              </>
            ) : (
              <>
                <Upload className="mx-auto h-12 w-12 text-blue-500 mb-4" />
                <h1 className="text-2xl font-bold mb-2">Data Tape Analyzer</h1>
                <p className="text-gray-600 mb-6">Upload a CSV data tape file or drag and drop</p>

                <label className="cursor-pointer inline-flex items-center px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700">
                  <Upload className="mr-2 h-5 w-5" />
                  Upload CSV File
                  <input type="file" accept=".csv,.txt" onChange={onFileUpload} className="hidden" />
                </label>
              </>
            )}

            {error && (
              <div className="mt-4 p-4 bg-red-50 border border-red-200 rounded-lg text-red-700">
                <AlertCircle className="inline mr-2 h-5 w-5" />
                {error}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
