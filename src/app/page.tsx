import Link from 'next/link';
import { TrendingUp, Wallet, Users, ArrowRight, ShieldCheck, Zap } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { getStats } from '@/server/service/ewa.service';
import { displayUsdc } from '@/lib/utils';

export const dynamic = 'force-dynamic';

async function fetchStats() {
  try {
    return await getStats();
  } catch {
    return { employers: 0, workers: 0, advancesReleased: 0, totalPulledUsdc: '0' };
  }
}

export default async function LandingPage() {
  const stats = await fetchStats();

  return (
    <div className="min-h-screen bg-gradient-to-br from-amber-50 via-white to-orange-50">
      {/* Nav */}
      <nav className="border-b border-amber-100 bg-white/80 backdrop-blur-sm sticky top-0 z-10">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-amber-600 flex items-center justify-center">
              <TrendingUp className="w-5 h-5 text-white" />
            </div>
            <span className="font-heading text-xl font-bold text-gray-900">Kasbon</span>
          </div>
          <Link href="/dashboard">
            <Button size="sm">
              Buka Dashboard
              <ArrowRight className="w-4 h-4" />
            </Button>
          </Link>
        </div>
      </nav>

      {/* Hero */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 pt-20 pb-16 text-center">
        <div className="inline-flex items-center gap-2 bg-amber-100 text-amber-800 rounded-full px-4 py-1.5 text-sm font-heading font-semibold mb-6">
          <Zap className="w-4 h-4" />
          Soroban SAC · USDC Settlement · MoneyGram Off-ramp
        </div>

        <div className="w-20 h-20 rounded-2xl bg-amber-600 flex items-center justify-center mx-auto mb-6 shadow-lg">
          <TrendingUp className="w-10 h-10 text-white" />
        </div>

        <h1 className="font-heading text-5xl sm:text-6xl font-bold text-gray-900 mb-4">
          Kasbon
        </h1>
        <p className="text-xl sm:text-2xl text-amber-700 font-heading font-semibold mb-4">
          Draw your earned wages. No payday loans.
        </p>
        <p className="text-lg text-gray-600 max-w-2xl mx-auto mb-10">
          Kasbon lets factory workers pull their already-earned salary before payday —
          settling instantly in USDC via Soroban, and cashing out locally through MoneyGram.
          No interest. No lenders. Just your own money, early.
        </p>

        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <Link href="/dashboard">
            <Button size="lg" className="w-full sm:w-auto">
              Lihat Dashboard
              <ArrowRight className="w-5 h-5" />
            </Button>
          </Link>
          <Link href="/dashboard">
            <Button size="lg" variant="outline" className="w-full sm:w-auto">
              Tarik Kasbon Sekarang
            </Button>
          </Link>
        </div>
      </section>

      {/* Stats bar */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 pb-12">
        <div className="bg-white rounded-2xl border border-amber-100 shadow-sm p-6">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-6">
            <div className="text-center">
              <p className="text-3xl font-heading font-bold text-amber-600">{stats.employers}</p>
              <p className="text-sm text-gray-500 mt-1">Perusahaan</p>
            </div>
            <div className="text-center">
              <p className="text-3xl font-heading font-bold text-amber-600">{stats.workers}</p>
              <p className="text-sm text-gray-500 mt-1">Karyawan Aktif</p>
            </div>
            <div className="text-center">
              <p className="text-3xl font-heading font-bold text-amber-600">
                {stats.advancesReleased}
              </p>
              <p className="text-sm text-gray-500 mt-1">Kasbon Diproses</p>
            </div>
            <div className="text-center">
              <p className="text-3xl font-heading font-bold text-amber-600">
                {displayUsdc(stats.totalPulledUsdc)}
              </p>
              <p className="text-sm text-gray-500 mt-1">Total USDC Ditarik</p>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 pb-20">
        <h2 className="font-heading text-2xl font-bold text-center text-gray-900 mb-8">
          Cara Kerja Kasbon
        </h2>
        <div className="grid sm:grid-cols-3 gap-6">
          <div className="bg-white rounded-xl border border-amber-100 p-6 shadow-sm">
            <div className="w-12 h-12 rounded-xl bg-amber-50 flex items-center justify-center mb-4">
              <Wallet className="w-6 h-6 text-amber-600" />
            </div>
            <h3 className="font-heading font-semibold text-gray-900 mb-2">Upah Terakumulasi</h3>
            <p className="text-gray-600 text-sm">
              Setiap hari kerja, upah Rp64.000/hari masuk ke saldo USDC kamu secara otomatis via
              Soroban smart contract.
            </p>
          </div>
          <div className="bg-white rounded-xl border border-amber-100 p-6 shadow-sm">
            <div className="w-12 h-12 rounded-xl bg-amber-50 flex items-center justify-center mb-4">
              <TrendingUp className="w-6 h-6 text-amber-600" />
            </div>
            <h3 className="font-heading font-semibold text-gray-900 mb-2">Tarik Kapan Saja</h3>
            <p className="text-gray-600 text-sm">
              Tarik hingga 67% dari upah yang sudah kamu kerjakan. USDC langsung release ke
              akun Stellar dalam detik.
            </p>
          </div>
          <div className="bg-white rounded-xl border border-amber-100 p-6 shadow-sm">
            <div className="w-12 h-12 rounded-xl bg-amber-50 flex items-center justify-center mb-4">
              <ShieldCheck className="w-6 h-6 text-amber-600" />
            </div>
            <h3 className="font-heading font-semibold text-gray-900 mb-2">Cairkan via MoneyGram</h3>
            <p className="text-gray-600 text-sm">
              Gunakan kode MoneyGram untuk mengambil Rupiah tunai di gerai terdekat.
              SEP-24 off-ramp, tanpa bunga.
            </p>
          </div>
        </div>
      </section>

      {/* Demo persona */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 pb-20">
        <div className="bg-gradient-to-r from-amber-600 to-orange-500 rounded-2xl p-8 text-white">
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-6">
            <div className="w-16 h-16 rounded-full bg-white/20 flex items-center justify-center flex-shrink-0">
              <Users className="w-8 h-8 text-white" />
            </div>
            <div className="flex-1">
              <p className="font-heading text-sm font-semibold uppercase tracking-wide opacity-80 mb-1">
                Cerita Rizki
              </p>
              <h3 className="font-heading text-2xl font-bold mb-2">
                Rizki Fauzan, pekerja pabrik di Bandung
              </h3>
              <p className="opacity-90">
                Hari ke-15 bulan ini. Rizki sudah kerjakan 15 hari = 120 USDC (± Rp1.920.000).
                Kontrakan jatuh tempo. Dia tarik 80 USDC kasbon — langsung cair, bayar kontrakan
                lewat MoneyGram. Tanpa pinjaman, tanpa bunga.
              </p>
            </div>
            <Link href="/dashboard">
              <Button
                size="lg"
                className="bg-white text-amber-700 hover:bg-amber-50 w-full sm:w-auto"
              >
                Coba Demo
                <ArrowRight className="w-5 h-5" />
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-amber-100 py-8 text-center text-sm text-gray-500">
        <div className="flex items-center justify-center gap-2 mb-2">
          <TrendingUp className="w-4 h-4 text-amber-600" />
          <span className="font-heading font-semibold text-gray-700">Kasbon</span>
        </div>
        <p>Built on Stellar · Powered by Soroban · Stellar APAC Hackathon 2025</p>
      </footer>
    </div>
  );
}
