const fs = require('fs');
let content = fs.readFileSync('src/routes/kasir.tsx', 'utf8');

const regex = /<input[\s\n]*type="text"[\s\n]*\{readyPrescriptions && readyPrescriptions\.length > 0 && \([\s\n]*<div className="mb-2">[\s\n]*<select[^]*?<\/select>[\s\n]*<\/div>[\s\n]*\)\}[\s\n]*placeholder="Nama Dokter"/m;

const replacement = `{readyPrescriptions && readyPrescriptions.length > 0 && (
  <div className="mb-2">
    <select 
      className="w-full p-2.5 bg-blue-50 dark:bg-blue-500/10 border border-blue-200 dark:border-blue-500/30 rounded-xl text-sm font-semibold text-blue-800 dark:text-blue-300 focus:ring-2 focus:ring-blue-500 appearance-none"
      value={selectedPrescriptionId || ''}
      onChange={(e) => {
        const pId = Number(e.target.value)
        setSelectedPrescriptionId(pId)
        const p = readyPrescriptions.find((x: any) => x.id === pId)
        if (p) {
          setDoctorName(p.doctor_name)
          setPatientName(p.patient_name)
          setPrescriptionNumber(p.prescription_number)
        } else {
          setDoctorName('')
          setPatientName('')
          setPrescriptionNumber('')
        }
      }}
    >
      <option value="">-- Tarik dari E-Resep yang Disiapkan --</option>
      {readyPrescriptions.map((p: any) => (
        <option key={p.id} value={p.id}>{p.prescription_number} - {p.patient_name}</option>
      ))}
    </select>
  </div>
)}
<input 
  type="text" 
  placeholder="Nama Dokter"`;

content = content.replace(regex, replacement);
fs.writeFileSync('src/routes/kasir.tsx', content);
console.log("Fixed!");
