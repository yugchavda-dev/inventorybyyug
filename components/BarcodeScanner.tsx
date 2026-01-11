
import React, { useState } from 'react';
import { Camera, Scan, X } from 'lucide-react';

interface BarcodeScannerProps {
  onScan: (barcode: string) => void;
}

const BarcodeScanner: React.FC<BarcodeScannerProps> = ({ onScan }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [manualBarcode, setManualBarcode] = useState('');

  const handleSimulateScan = () => {
    // In a real app, this would use a library like @zxing/library
    // Here we simulate a successful scan after 1.5 seconds
    setTimeout(() => {
      onScan(Math.floor(Math.random() * 9000000000000).toString());
      setIsOpen(false);
    }, 1500);
  };

  return (
    <div className="w-full">
      <div className="flex gap-2">
        <div className="relative flex-1">
          <input
            type="text"
            placeholder="Scan or Enter Barcode"
            value={manualBarcode}
            onChange={(e) => setManualBarcode(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                onScan(manualBarcode);
                setManualBarcode('');
              }
            }}
            className="w-full pl-10 pr-4 py-3 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none transition-all shadow-sm"
          />
          <Scan className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={20} />
        </div>
        <button
          onClick={() => setIsOpen(true)}
          className="p-3 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition-colors shadow-sm"
        >
          <Camera size={24} />
        </button>
      </div>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-80 p-4">
          <div className="bg-white w-full max-w-md rounded-2xl overflow-hidden shadow-2xl relative">
            <button 
              onClick={() => setIsOpen(false)}
              className="absolute top-4 right-4 p-2 bg-slate-100 rounded-full hover:bg-slate-200 z-10"
            >
              <X size={20} />
            </button>
            
            <div className="aspect-square bg-slate-900 flex flex-col items-center justify-center p-8 text-center relative overflow-hidden">
              <div className="absolute top-1/2 left-0 right-0 h-0.5 bg-red-500 shadow-[0_0_15px_rgba(239,68,68,1)] animate-pulse" />
              <Scan size={80} className="text-white opacity-20 mb-4" />
              <p className="text-white text-sm font-medium">Align barcode within the window</p>
              
              <div className="mt-8 space-y-3 w-full">
                <button 
                  onClick={handleSimulateScan}
                  className="w-full py-3 bg-white/10 hover:bg-white/20 text-white border border-white/20 rounded-xl transition-all font-medium"
                >
                  Simulate Camera Scan
                </button>
              </div>
            </div>
            
            <div className="p-6">
              <p className="text-slate-500 text-xs text-center">
                This simulates camera-based scanning for the prototype. In production, this uses a real-time video stream decoder.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default BarcodeScanner;
