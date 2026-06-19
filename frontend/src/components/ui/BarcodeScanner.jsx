import { useEffect, useRef, useState } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import { X, Camera, CameraOff } from 'lucide-react';

export default function BarcodeScanner({ onScan, onClose, title = "Escanear código" }) {
  const [isRunning, setIsRunning] = useState(false);
  const [error, setError] = useState('');
  const scannerRef = useRef(null);
  const containerRef = useRef(null);

  useEffect(() => {
    return () => {
      stopScanner();
    };
  }, []);

  const startScanner = async () => {
    if (!containerRef.current) return;

    try {
      setError('');
      const scanner = new Html5Qrcode(containerRef.current.id);
      scannerRef.current = scanner;

      await scanner.start(
        { facingMode: "environment" },
        {
          fps: 10,
          qrbox: { width: 280, height: 150 },
          aspectRatio: 1.7778,
        },
        (decodedText) => {
          onScan(decodedText);
          stopScanner();
        },
        () => {}
      );
      setIsRunning(true);
    } catch (err) {
      setError('No se pudo acceder a la cámara. Verifica los permisos.');
      console.error(err);
    }
  };

  const stopScanner = async () => {
    if (scannerRef.current) {
      try {
        const state = scannerRef.current.getState();
        if (state === 2) {
          await scannerRef.current.stop();
        }
        scannerRef.current.clear();
      } catch {}
      scannerRef.current = null;
    }
    setIsRunning(false);
  };

  return (
    <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-[70] p-4">
      <div className="bg-white rounded-xl w-full max-w-md overflow-hidden">
        <div className="flex items-center justify-between px-4 py-3 border-b">
          <div className="flex items-center gap-2">
            <Camera className="text-blue-600" size={20} />
            <h3 className="font-semibold text-gray-800">{title}</h3>
          </div>
          <button onClick={() => { stopScanner(); onClose(); }}
            className="p-1 hover:bg-gray-100 rounded-lg"><X size={20} /></button>
        </div>

        <div className="p-4">
          {!isRunning ? (
            <div className="text-center py-8">
              <CameraOff className="mx-auto text-gray-400 mb-4" size={48} />
              <p className="text-gray-500 mb-4">Presiona el botón para activar la cámara</p>
              {error && <p className="text-red-500 text-sm mb-4">{error}</p>}
              <button onClick={startScanner}
                className="bg-blue-600 text-white px-6 py-3 rounded-lg flex items-center gap-2 mx-auto hover:bg-blue-700 transition-colors">
                <Camera size={20} /> Activar cámara
              </button>
            </div>
          ) : (
            <div>
              <div id="barcode-reader" ref={containerRef} className="rounded-lg overflow-hidden" />
              <p className="text-center text-sm text-gray-500 mt-3">
                Apunta la cámara al código de barras
              </p>
              <button onClick={stopScanner}
                className="w-full mt-3 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors">
                Detener cámara
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
