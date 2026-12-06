import { useState } from "react";

// Logika bisnis sederhana (bisa diedit mahasiswa untuk latihan PR & conflict)
export function tambahAngka(nilaiLama) {
  return nilaiLama + 1;
}

const anggotaKelompok = [
  "Mahasiswa 1",
  "Mahasiswa 2",
];

export default function App() {
  const [total, setTotal] = useState(0);

  return (
    <main style={{ fontFamily: "sans-serif", maxWidth: 480, margin: "40px auto" }}>
      <h1>Demo Build, CI & CD - testing ini fixing dari user harun yg ke 2</h1>
      <h2>Menambahk Feature ini dari colaborator harun</h2>	 
     <p>Counter: <strong>{total}</strong></p>
      <button onClick={() => setTotal((n) => tambahAngka(n))}>
        Tambah (+1)
      </button>

      <h3>Anggota Tim</h3>
      <ul>
        {anggotaKelompok.map((nama) => (
          <li key={nama}>{nama}</li>
        ))}
      </ul>
    </main>
  );
}
