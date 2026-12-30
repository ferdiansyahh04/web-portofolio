import blackstore69 from './assets/projects/blackstore69.jpg';
import posiva from './assets/projects/posiva.jpg';
import sportbooking from './assets/projects/sportbooking.jpg';
import nexgear from './assets/projects/nexgear.jpg';

export const EMAIL = 'ferdiansyahh670@gmail.com';
export const GITHUB = 'https://github.com/ferdiansyahh04';
export const LINKEDIN = 'https://www.linkedin.com/in/rizky-ferdiansyah/';
export const CV = `${import.meta.env.BASE_URL}cv.pdf`;

// Oldest first: the order matches the racks, so JOBS[0] is node 1 in network.js.
// `tag` is the short label that floats above the rack.
export const JOBS = [
  {
    role: 'IT Helpdesk',
    company: 'Anugrah Karunia Perkasa Abadi',
    tag: 'Anugrah Karunia',
    period: 'Apr 2019 – Agu 2019',
    description:
      'Memberikan technical support level pertama untuk klien, log dan tracking keluhan teknis, serta membantu network monitoring dan basic troubleshooting.',
    tech: ['Helpdesk', 'Network Monitoring'],
  },
  {
    role: 'IT Helpdesk',
    company: 'Pemuda Berkarya Manunggal',
    tag: 'PBM Helpdesk',
    period: 'Sep 2019 – Des 2020',
    description:
      'First-level technical support via ticketing dan komunikasi langsung. Diagnosa isu jaringan dan sistem dasar, monitoring performa downstream/upstream, eskalasi ke tim NOC/engineering bila diperlukan.',
    tech: ['Ticketing', 'Network Monitoring', 'Troubleshooting'],
  },
  {
    role: 'Network & System Administrator',
    company: 'Botnix, remote',
    tag: 'Botnix',
    period: 'Des 2020 – kini',
    description:
      'Mengelola dan memelihara Virtual Private Server (VPS), Proxmox VE, dan Proxmox Backup Server. Menangani VPN tunnel, static routing, isu database produksi, serta maintenance website (SSL, DNS, hosting accessibility).',
    tech: ['Proxmox VE', 'VPS', 'Linux', 'VPN', 'cPanel', 'NGINX'],
  },
  {
    role: 'Network Operation Center',
    company: 'Pemuda Berkarya Manunggal',
    tag: 'PBM NOC',
    period: 'Des 2020 – Feb 2022',
    description:
      'Troubleshoot isu jaringan dan sistem, konfigurasi router/switch dan wireless radio, menangani VPN tunnel, failover, load balancing, dan firewall. Maintenance dasar PABX/IP PBX dan monitoring traffic jaringan.',
    tech: ['Mikrotik', 'Cisco', 'VPN', 'PABX', 'Firewall'],
  },
  {
    role: 'Network Operation Center',
    company: 'Samudra Kilat Indonesia',
    tag: 'Samudra Kilat',
    period: 'Feb 2022 – kini',
    description:
      'Memonitor performa jaringan dan sistem produksi 24/7, menangani VPN tunnel, failover, load balancing, OSPF, VLAN, dan firewall. Diagnosa isu database, mail server, serta IP PBX/VoIP, dan eskalasi insiden kritis berdasarkan prioritas SLA.',
    tech: ['Mikrotik', 'OSPF', 'VLAN', 'Linux', 'Fortigate', 'VoIP'],
  },
];

// `unit` is the kind of rack unit that slides out while the skill is active.
export const SKILLS = [
  { name: 'Jaringan', unit: 'patch', items: 'Mikrotik (OSPF, VLAN, VPN/IPsec, failover, load balancing), switch Cisco, HP, Aruba, Alcatel' },
  { name: 'Infrastruktur', unit: 'ups', items: 'Proxmox VE, Linux, NGINX' },
  { name: 'Keamanan', unit: 'bezel', items: 'Firewall Fortigate' },
  { name: 'Pemantauan', unit: 'switch', items: 'Zabbix, LibreNMS, MRTG, Cacti' },
  { name: 'Basis data', unit: 'storage', items: 'MySQL, MariaDB, MongoDB' },
  { name: 'Web dan aplikasi', unit: 'server', items: 'React, Next.js, TypeScript, Express, PHP (CodeIgniter), Java' },
];

export const PROJECTS = [
  {
    name: 'black.store69',
    image: blackstore69,
    role: 'Fullstack Developer',
    tech: 'Next.js, TypeScript, SQLite, QRIS, Digiflazz API',
    description:
      'Toko top up game, pulsa, paket data, serta tagihan listrik dan air. Pembayaran QRIS masuk, pesanan diproses otomatis lewat API pemasok. Ada pelacakan pesanan, notifikasi WhatsApp, dan dasbor admin.',
    link: 'https://blackstore69.web.id',
    action: 'Buka black.store69',
  },
  {
    name: 'Posiva',
    image: posiva,
    role: 'Fullstack Developer',
    tech: 'React, Express, Prisma, Vite UI, Docker',
    description: 'Kasir dan stok barang berbasis web untuk toko komputer, aksesori, ponsel, sampai minimarket.',
    link: 'https://github.com/ferdiansyahh04/web-stock-kasir',
    action: 'Lihat kode Posiva',
  },
  {
    name: 'Sport Booking',
    image: sportbooking,
    role: 'Java Developer',
    tech: 'Java Swing, MySQL, JDBC, NetBeans',
    description:
      'Aplikasi desktop untuk reservasi lapangan futsal, basket, dan bulu tangkis. Jadwal bentrok ditolak otomatis, akses dibagi untuk admin dan karyawan, dan ada empat laporan pendapatan, pelanggan, serta pemakaian lapangan.',
    link: 'https://github.com/ferdiansyahh04/booking-lapangan',
    action: 'Lihat kode Sport Booking',
  },
  {
    name: 'NexGear',
    image: nexgear,
    role: 'Fullstack Developer',
    tech: 'CodeIgniter 4, MySQL, Bootstrap 5, PHP',
    description: 'Toko perlengkapan gaming dengan stok real-time, dasbor admin, login dua langkah (2FA), dan checkout yang ringkas.',
    link: 'https://github.com/ferdiansyahh04/nexgear-my-id',
    action: 'Lihat kode NexGear',
  },
];

export const STATS = [
  ['99.9%', 'uptime'],
  ['50+', 'server dikelola'],
  ['12+', 'proyek selesai'],
  ['7+', 'tahun pengalaman'],
];

export const EDUCATION = [
  { degree: 'S1 Teknik Informatika', school: 'Universitas Indraprasta PGRI, Jakarta', period: '2023 – kini' },
  { degree: 'Teknik Komputer & Jaringan', school: 'SMK Taruna Abdi Bangsa, Kebumen', period: '2015 – 2018' },
];
