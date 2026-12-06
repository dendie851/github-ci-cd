# Panduan Teknis DevOps: GitHub Source, Auto CI, dan Auto CD ke Vercel

Panduan ini disusun sebagai dokumentasi konseptual sekaligus praktik DevOps *end-to-end* mulai dari pengelolaan kode sumber (*source code*), kolaborasi tim, hingga otomatisasi **Auto CI** (*Continuous Integration*) dan **Auto CD** (*Continuous Deployment*). Secara umum, alur DevOps bekerja dengan memantau perubahan pada *trigger branch* di repositori Git, menjalankan proses **Auto CI** (pengujian unit, pengecekan keamanan dan kualitas kode, serta *build*/*compile* artefak siap pakai), lalu meneruskannya ke **Auto CD** untuk mengirim hasil *build* secara otomatis ke berbagai target infrastruktur server (seperti *Dedicated Server*, *VM*, *Docker*, *Kubernetes*, maupun *cloud hosting*) melalui protokol seperti SSH atau HTTP/*webhook*. Sebagai simulasi praktis, repositori ini menggunakan **Git**, **GitHub**, **GitHub Actions** (untuk *build* aplikasi Node.js/React ke folder `dist/`), dan **Vercel** sebagai target server simulasi.

---

## Daftar Isi

- [1. Pendahuluan dan Arsitektur Sistem](#1-pendahuluan-dan-arsitektur-sistem)
  - [1.1 Diagram Alur Source Code, Auto CI, dan Auto CD](#11-diagram-alur-source-code-auto-ci-dan-auto-cd)
  - [1.2 Diagram Alur Kolaborasi Tim dan Pull Request](#12-diagram-alur-kolaborasi-tim-dan-pull-request)
- [2. Konsep Dasar DevOps](#2-konsep-dasar-devops)
  - [2.1 Git sebagai Source dan History](#21-git-sebagai-source-dan-history)
  - [2.2 Kolaborasi Tim dan Cara Mencegah Conflict](#22-kolaborasi-tim-dan-cara-mencegah-conflict)
  - [2.3 Continuous Integration dengan GitHub Actions](#23-continuous-integration-dengan-github-actions)
  - [2.4 Continuous Deployment ke Vercel](#24-continuous-deployment-ke-vercel)
- [3. Panduan Langkah demi Langkah](#3-panduan-langkah-demi-langkah)
  - [3.1 Bagian 1: GitHub Repository](#31-bagian-1-github-repository)
    - [3.1.1 Pembuatan Repository dan Push Awal](#311-pembuatan-repository-dan-push-awal)
    - [3.1.2 Verifikasi Repository dan Riwayat Perubahan](#312-verifikasi-repository-dan-riwayat-perubahan)
  - [3.2 Bagian 2: Pull Request dan Kolaborasi](#32-bagian-2-pull-request-dan-kolaborasi)
    - [3.2.1 Aturan Branch Protection dan Undangan Kolaborator](#321-aturan-branch-protection-dan-undangan-kolaborator)
    - [3.2.2 Clone, Konfigurasi Git, dan Pembuatan Branch Fitur](#322-clone-konfigurasi-git-dan-pembuatan-branch-fitur)
    - [3.2.3 Edit Kode, Commit, Token, Push, dan Pull Request](#323-edit-kode-commit-token-push-dan-pull-request)
    - [3.2.4 Review, Approve, Merge ke Main, dan Auto Delete Branch](#324-review-approve-merge-ke-main-dan-auto-delete-branch)
  - [3.3 Bagian 3: Setup dan Jalankan CI](#33-bagian-3-setup-dan-jalankan-ci)
    - [3.3.1 Konfigurasi Workflow CI dan Script Build Node.js](#331-konfigurasi-workflow-ci-dan-script-build-nodejs)
    - [3.3.2 Eksekusi Pipeline CI, Artifact dist, dan Uji Lokal](#332-eksekusi-pipeline-ci-artifact-dist-dan-uji-lokal)
  - [3.4 Bagian 4: Setup dan Jalankan CD ke Vercel](#34-bagian-4-setup-dan-jalankan-cd-ke-vercel)
    - [3.4.1 Setup Project Vercel dan Deploy Awal](#341-setup-project-vercel-dan-deploy-awal)
    - [3.4.2 Pengambilan Credentials dan GitHub Secrets](#342-pengambilan-credentials-dan-github-secrets)
    - [3.4.3 Update Pipeline CD dan Verifikasi Auto Deploy](#343-update-pipeline-cd-dan-verifikasi-auto-deploy)
- [4. Referensi Konfigurasi dan Catatan Folder Aktual](#4-referensi-konfigurasi-dan-catatan-folder-aktual)
  - [4.1 Ringkasan Konfigurasi Proyek](#41-ringkasan-konfigurasi-proyek)
  - [4.2 Catatan Penyesuaian Nama File di Folder ss](#42-catatan-penyesuaian-nama-file-di-folder-ss)

---

## 1. Pendahuluan dan Arsitektur Sistem

Pipeline yang dibangun pada repositori ini menghubungkan aktivitas pengkodean developer hingga aplikasi siap diakses secara online oleh pengguna tanpa proses *upload* manual berulang.

### 1.1 Diagram Alur Source Code, Auto CI, dan Auto CD

Diagram berikut menggambarkan konsep arsitektur **Source Code -> Auto CI -> Auto CD** secara global sebelum diterapkan pada simulasi GitHub Actions dan Vercel:

![Diagram Alur Source Code, Auto CI, dan Auto CD](design/flow-source-code-ci-cd.png)

Secara global, tiga tahapan utama pada diagram tersebut bekerja sebagai berikut:

1. **Source Code Program (`Set Trigger Branch`, contoh: `main branch`):**
   Seluruh kode sumber disimpan pada repositori Git dan ditentukan *branch* pemicunya (*trigger branch*, umumnya `main`). Setiap kali ada perubahan kode yang masuk ke *branch* tersebut (melalui *push* maupun *merge* Pull Request), pipeline otomatisasi langsung terpicu.

2. **Auto CI Running (*Continuous Integration* secara global):**
   Auto CI adalah proses otomatis yang berjalan di server pipeline begitu *trigger branch* menerima perubahan kode. Tujuannya memvalidasi kode dan menghasilkan paket aplikasi yang siap dijalankan. Output dari Auto CI secara umum meliputi:
   - **Running Unit Testing:** Menjalankan pengujian otomatis pada unit/fungsi kode untuk memastikan logika berjalan sesuai harapan.
   - **Running Test Security & Quality Code:** Memindai potensi celah keamanan (*vulnerability*), bug, serta memeriksa standar kualitas penulisan kode.
   - **Build Output:** Mengemas aplikasi beserta dependensinya menjadi artefak siap distribusi, seperti *Docker Container*, arsip `.tar` / `.zip`, atau paket web statis.
   - **Compile Program:** Mengompilasi *source code* menjadi file biner/installer siap eksekusi sesuai sistem target, misalnya `.exe` untuk Windows atau `.deb` untuk Linux.

3. **Auto CD Running (*Continuous Deployment* secara global):**
   Auto CD adalah tahap lanjutan otomatis setelah Auto CI dinyatakan sukses. Proses ini bertugas mengirimkan hasil *build* atau artefak aplikasi ke lingkungan server tanpa perlu menyalin file secara manual:
   - **Target Deploy:** Dapat diarahkan ke berbagai jenis infrastruktur, antara lain *Dedicated Server*, *Shared Hosting*, *Virtual Machine (VM)*, *Kubernetes*, *OpenShift*, *Docker*, maupun layanan *cloud* modern.
   - **Protocol Deploy:** Pengiriman ke server tujuan dapat menggunakan protokol **SSH**, **HTTP (*webhook*)**, API/CLI penyedia layanan, dan protokol distribusi lainnya.

> **Penerapan pada Simulasi Ini:** Pada praktik step-by-step di repositori ini, konsep global tersebut disimulasikan menggunakan **GitHub Actions** untuk mem-build aplikasi Node.js/React ke folder `dist/` sebagai *artifact* siap unduh/uji, dan **Vercel** sebagai target server simulasi yang menerima deploy otomatis melalui Vercel CLI/API.

### 1.2 Diagram Alur Kolaborasi Tim dan Pull Request

Agar pengembangan oleh beberapa developer tetap rapi dan aman, setiap perubahan tidak langsung dikirim ke *branch* `main`, melainkan mengikuti alur *branching* dan *Pull Request (PR)* berikut:

![Diagram Alur Kolaborasi Tim dan Pull Request](design/flow-pull-request.png)

Alur di atas membagi peran menjadi:
- **Lead Developer / Owner:** Menjaga kestabilan `branch main` dengan aturan *Branch Protection* serta melakukan *review* dan *approve* Pull Request.
- **Developer 1 & Developer 2 (Collaborator):** Mengambil salinan kode dari `main`, membuat *branch* terpisah (misalnya `Fix-001` atau `Feat-001`), melakukan perubahan, lalu mengajukan *Pull Request* agar diperiksa sebelum digabungkan kembali ke `main`.

---

## 2. Konsep Dasar DevOps

### 2.1 Git sebagai Source dan History

**Git** adalah sistem kontrol versi (*Version Control System*) yang mencatat setiap perubahan pada file kode sumber secara kronologis. Tanpa Git, pengembang sering menyimpan salinan folder manual seperti `project-final`, `project-final-revisi`, atau `project-final-fix`, yang menyulitkan pelacakan perubahan.

Dengan Git dan GitHub sebagai *remote repository*, tim memperoleh manfaat utama berikut:
- **Pusat Source Code (*Single Source of Truth*):** Seluruh anggota tim mengacu pada satu repositori utama yang terstruktur.
- **Pelacakan Riwayat (*History & Audit Trail*):** Setiap *commit* menyimpan informasi siapa yang mengubah kode (`user.name` dan `user.email`), kapan perubahan dilakukan, pesan perubahan (*commit message*), serta rincian baris yang ditambah/dihapus (*diff*).
- **Kemudahan Rollback:** Jika terjadi kesalahan atau bug pada perubahan terbaru, tim dapat meninjau riwayat *commit* atau mengembalikan kode ke versi sebelumnya yang stabil dengan cepat.

### 2.2 Kolaborasi Tim dan Cara Mencegah Conflict

Ketika beberapa orang mengerjakan proyek yang sama secara bersamaan, risiko terbesar adalah kode saling menimpa atau bentrok (*merge conflict*). Alur kolaborasi yang diterapkan pada panduan ini mencegah masalah tersebut melalui beberapa mekanisme:

1. **Proteksi Branch Utama (`main`):** Mengaktifkan *Branch Protection Rule* (*Require a pull request before merging* dan *Require approvals*) agar tidak ada yang bisa melakukan *push* langsung ke `main` tanpa tinjauan.
2. **Isolasi Pekerjaan per Branch:** Setiap fitur atau perbaikan dikerjakan pada *branch* tersendiri (contoh: `fitur/feat-001-feature-baru-a`), sehingga pekerjaan satu developer tidak mengganggu kode di `main` maupun pekerjaan developer lain.
3. **Sinkronisasi Berkala (`git pull`):** Sebelum mulai mengerjakan fitur baru atau sebelum *merge*, developer menarik pembaruan terbaru dari `main` agar basis kodenya selalu mutakhir.
4. **Code Review via Pull Request:** Owner atau Lead Developer memeriksa perbedaan kode (*diff*) pada PR. Jika dua orang mengubah baris file yang sama, Git akan menandai bagian tersebut sebagai *conflict* saat proses PR/merge agar diselesaikan secara sadar, bukan tertimpa diam-diam.

### 2.3 Continuous Integration dengan GitHub Actions

Secara global, **Continuous Integration (CI)** adalah praktik DevOps yang mengotomatiskan penggabungan, pengujian (*unit test*, *security & code quality test*), serta kompilasi/*build* kode (menjadi *Docker Container*, `.tar`, `.zip`, `.exe`, `.deb`, atau paket distribusi lainnya) setiap kali ada perubahan pada *trigger branch*. Dengan Auto CI, kesalahan kode terdeteksi lebih awal sebelum aplikasi masuk ke server produksi.

Pada simulasi proyek ini, workflow CI didefinisikan di `.github/workflows/ci.yaml` dan berjalan di runner `ubuntu-latest` milik GitHub Actions saat terjadi `pull_request` atau `push` ke *branch* `main` dengan tahapan:
1. **Checkout Code:** Mengambil kode terbaru dari repositori menggunakan `actions/checkout@v4`.
2. **Setup Node.js:** Menyiapkan runtime Node.js versi 22 menggunakan `actions/setup-node@v4`.
3. **Install Dependencies:** Menjalankan `npm install` untuk menginstal pustaka (`react`, `react-dom`, dan dependensi build).
4. **Build Application:** Menjalankan `npm run build` sesuai definisi di `package.json`, yang mem-bundle `src/App.jsx` menggunakan `esbuild` menjadi file statis di folder `dist/` (`dist/bundle.js` dan `dist/index.html`).
5. **Upload Build Artifact:** Mengunggah folder `dist/` sebagai *artifact* bernama `web-build-html` menggunakan `actions/upload-artifact@v4` agar dapat diunduh dan diuji langsung di browser sebelum atau sesudah deployment.

### 2.4 Continuous Deployment ke Vercel

Secara global, **Continuous Deployment (CD)** adalah kelanjutan dari Auto CI yang mengotomatiskan proses pengiriman (*deploy*) artefak hasil *build* yang sudah lolos verifikasi langsung ke server target—baik berupa *Dedicated Server*, *Shared Hosting*, *VM*, *Docker*, *Kubernetes*, *OpenShift*, maupun platform *cloud*—menggunakan protokol seperti SSH, HTTP (*webhook*), atau API/CLI tanpa intervensi manual.

Dalam simulasi panduan ini, **Vercel** digunakan sebagai target server untuk menghosting aplikasi web statis hasil build (`dist/`). Alur kerjanya meliputi:
1. Membuat proyek awal di Vercel dan melakukan deploy uji coba dari folder hasil *build* untuk mendapatkan domain publik (`.vercel.app`).
2. Mengambil kredensial integrasi dari Vercel: `Project ID`, `Team/Org ID`, dan `API Token`.
3. Menyimpan ketiga kredensial tersebut secara aman di **GitHub Repository Secrets** (`VERCEL_PROJECT_ID`, `VERCEL_ORG_ID`, `VERCEL_TOKEN`).
4. Menambahkan step **Deploy to Vercel** pada `.github/workflows/ci.yaml` dengan kondisi `if: "github.event_name == 'push' && github.ref == 'refs/heads/main'"`, sehingga setiap kali kode masuk/di-merge ke `main`, GitHub Actions otomatis men-deploy folder `dist/` ke produksi Vercel.

---

## 3. Panduan Langkah demi Langkah

Berikut adalah panduan lengkap beserta bukti visual (*screenshot*) pada folder `ss/` yang diurutkan sesuai nomor langkah.

### 3.1 Bagian 1: GitHub Repository

Bagian ini membahas pembuatan repositori baru di GitHub hingga melakukan *commit* dan *push* pertama dari komputer lokal.

#### 3.1.1 Pembuatan Repository dan Push Awal

1. **Buat repository baru di GitHub (`github.com/new`):** Isi nama repository (misalnya `github-ci-cd`), pilih visibilitas `Public`, lalu klik **Create repository**.
   ![Langkah 1 - Membuat repository baru di GitHub](ss/1-github-new.png)

2. **Salin URL remote repository:** Setelah repository dibuat, GitHub menampilkan halaman *Quick setup* berisi URL HTTPS (`https://github.com/dendie851/github-ci-cd.git`) serta petunjuk perintah Git untuk menghubungkan proyek lokal ke GitHub.
   ![Langkah 2 - Halaman quick setup dan URL remote repository](ss/2-github-pull.png)

3. **Cek status file lokal (`git status`):** Di direktori proyek lokal, jalankan `git status` untuk memastikan folder kerja (seperti `src/` dan `ss/`) sudah terdeteksi oleh Git sebagai *untracked files*.
   ![Langkah 3 - Cek status Git lokal](ss/3-github-status.png)

4. **Tambahkan file ke staging dan lakukan commit awal (`git add .` & `git commit`):** Jalankan `git add .` lalu `git commit -m "add: menambah file folder src dan ss"` untuk menyimpan snapshot awal ke riwayat Git.
   ![Langkah 4 - Menambahkan file dan melakukan commit awal](ss/4-github-add-commit.png)

5. **Push ke remote repository (`git push`):** Unggah *commit* lokal ke *branch* `main` di GitHub. Output terminal memastikan `main -> main` berhasil dikirim.
   ![Langkah 5 - Push commit awal ke branch main di GitHub](ss/5-github-push.png)

#### 3.1.2 Verifikasi Repository dan Riwayat Perubahan

6. **Periksa isi file di GitHub:** Buka salah satu file (misalnya `src/App.jsx`) di antarmuka GitHub untuk memastikan kode sumber sudah tampil dengan benar.
   ![Langkah 6 - Melihat file src/App.jsx di GitHub](ss/6-github-show-repository.png)

7. **Periksa struktur direktori utama repository:** Pada halaman utama repository (`tree/main`), terlihat folder `src` dan `ss` beserta pesan *commit* terakhir.
   ![Langkah 7 - Melihat struktur repository pada branch main](ss/7-github-show-repository-2.png)

8. **Cek detail perubahan (*commit diff*):** Klik *commit* untuk meninjau daftar file yang berubah beserta baris kode yang ditambahkan (ditandai warna hijau). Ini membuktikan Git mencatat riwayat perubahan secara rinci.
   ![Langkah 8 - Melihat detail perubahan pada commit](ss/8-github-show-repository-dan-cek-perubahan.png)

---

### 3.2 Bagian 2: Pull Request dan Kolaborasi

Bagian ini memperlihatkan skenario kolaborasi antara **Owner** repositori dan **Collaborator** menggunakan *Branch Protection Rules*, *branch* fitur terpisah, dan *Pull Request*.

#### 3.2.1 Aturan Branch Protection dan Undangan Kolaborator

9. **Buat Branch Protection Rule untuk `main`:** Masuk ke **Settings > Branches > Add branch protection rule**. Masukkan pola `main`, lalu centang **Require a pull request before merging** dan **Require approvals**.
   ![Langkah 9 - Mengatur aturan proteksi branch main](ss/9-github-set-branch-rules-require-pull.png)

10. **Pastikan Branch Protection Rule aktif:** Simpan pengaturan dan pastikan aturan untuk `main` sudah terdaftar aktif sehingga *push* langsung tanpa Pull Request tidak diizinkan.
    ![Langkah 10 - Branch protection rule main aktif](ss/10-github-set-branch-rules-require-pull-active.png)

11. **Undang kolaborator ke repository:** Masuk ke **Settings > Collaborators**, lalu klik **Add people** untuk mengundang akun anggota tim (kolaborator).
    ![Langkah 11 - Menambahkan kolaborator pada repository](ss/11-github-set-collabolator.png)

12. **Kolaborator membuka undangan:** Akun kolaborator menerima undangan akses repository dari pemilik proyek.
    ![Langkah 12 - Kolaborator melihat undangan akses](ss/12-github-collabolator-accept.png)

13. **Kolaborator menyetujui undangan (*Accept invitation*):** Kolaborator menekan tombol penerimaan undangan agar mendapat izin berkontribusi pada repository.
    ![Langkah 13 - Kolaborator menyetujui undangan](ss/13-github-collabolator-accept-2.png)

14. **Verifikasi status kolaborator oleh Owner:** Di halaman **Settings > Collaborators**, status kolaborator kini tercatat sudah menerima undangan.
    ![Langkah 14 - Owner memastikan undangan kolaborator sudah diterima](ss/14-github-collabolator-accepted-di-cek-oleh-pengirim-sudah-di-terima.png)

15. **Verifikasi batasan hak akses kolaborator:** Kolaborator hanya dapat berkontribusi pada kode/branch dan tidak memiliki akses mengubah **Settings** maupun aturan *branch protection* milik Owner.
    ![Langkah 15 - Kolaborator tidak memiliki akses ke pengaturan branch](ss/15-github-collabolator-tidak-memilik-akses-setting-di-branch-tersebut.png)

#### 3.2.2 Clone, Konfigurasi Git, dan Pembuatan Branch Fitur

16. **Clone repository di lingkungan lokal kolaborator:** Kolaborator menyalin URL repository dan menjalankan perintah `git clone` untuk mengunduh proyek.
    ![Langkah 16 - Kolaborator melakukan clone repository](ss/16-github-collabolator-cloning-repository.png)

17. **Verifikasi remote tujuan repository:** Masuk ke folder hasil *clone* dan cek konfigurasi remote (`git remote -v`) untuk memastikan arah *fetch* dan *push* mengarah ke repository yang benar.
    ![Langkah 17 - Cek tujuan remote repository hasil clone](ss/17-github-collabolator-cloning-repository-cek-tujuan-repository.png)

18. **Atur identitas Git lokal (`user.name` dan `user.email`):** Kolaborator menetapkan nama dan email pada konfigurasi Git agar setiap *commit* tercatat jelas atas nama pengubahnya.
    ![Langkah 18 - Memberi identitas user dan email Git kolaborator](ss/18-github-collabolator-cloning-repository-memberi-indentitas-user-dan-email.png)

19. **Buat branch baru untuk fitur atau perbaikan:** Kolaborator membuat *branch* baru dari `main` (misalnya `fitur/feat-001-feature-baru-a`) agar perubahan terisolasi dan tidak mengganggu `main`.
    ![Langkah 19 - Membuat branch baru untuk fitur kolaborator](ss/19-github-collabolator-cloning-repository-creata-new-branch-for-some-feature-fix.png)

20. **Periksa branch yang sedang aktif:** Jalankan `git branch` untuk memastikan kolaborator sudah berpindah dan aktif bekerja di *branch* fitur, bukan di `main`.
    ![Langkah 20 - Cek branch aktif milik kolaborator](ss/20-github-collabolator-repository-check-branch-active-user-colabolator.png)

#### 3.2.3 Edit Kode, Commit, Token, Push, dan Pull Request

21. **Periksa struktur file kerja sebelum edit:** Kolaborator mengecek isi direktori proyek (`ls -al`) untuk memastikan lokasi file `src/App.jsx`.
    ![Langkah 21 - Mengecek daftar file sebelum mengubah aplikasi](ss/21-github-collabolator-update-file-app.png)

22. **Buka editor, lalu lakukan `git add` dan `git commit`:**
    - Buka file `src/App.jsx` menggunakan editor (seperti `vi src/App.jsx`) untuk menambahkan fitur baru.
      ![Langkah 22a - Membuka file src/App.jsx dengan editor](ss/22-github-collabolator-update-file-app-2.png)
    - Cek perubahan dengan `git status`, lalu jalankan `git add .` dan `git commit -m "feat: menambah feature baru A"`.
      ![Langkah 22b - Staging dan commit perubahan di branch fitur](ss/22-github-collabolator-update-file-add-and-commit.png)

23. **Tinjau hasil perubahan pada `src/App.jsx`:** Pada file `src/App.jsx`, terlihat baris tambahan `<h2>Menambahk Feature ini dari colaborator harun</h2>` sebagai fitur baru yang dikerjakan kolaborator.
    ![Langkah 23 - Detail perubahan kode pada src/App.jsx](ss/23-github-collabolator-update-file-app-3.png)

24. **Buat Personal Access Token (PAT) di GitHub (Langkah 1):** Untuk melakukan *push* via HTTPS, kolaborator membuka menu pembuatan token akses di pengaturan akun GitHub.
    ![Langkah 24 - Memulai pembuatan Personal Access Token untuk push](ss/24-github-collabolator-create-token-push.png)

25. **Atur cakupan izin token dan salin hasilnya (Langkah 2):** Pilih izin akses repository yang dibutuhkan lalu salin token yang dihasilkan untuk autentikasi *push*.
    ![Langkah 25 - Konfigurasi dan penyalinan token GitHub](ss/25-github-collabolator-create-token-push-2.png)

26. **Push branch fitur ke GitHub (`git push`):** Kolaborator mengirim *commit* dari *branch* `fitur/feat-001-feature-baru-a` ke remote repository GitHub menggunakan kredensial token.
    ![Langkah 26 - Push branch fitur kolaborator ke GitHub](ss/26-github-collabolator-push.png)

27. **Verifikasi branch baru tampil di GitHub:** Pada halaman repository GitHub, muncul notifikasi bahwa *branch* baru dari kolaborator sudah diterima dan siap dibuatkan Pull Request.
    ![Langkah 27 - Branch baru tampil di GitHub setelah push](ss/27-github-collabolator-push-new-branch-created.png)

28. **Cek riwayat commit kolaborator di GitHub:** Buka daftar *commit* untuk memastikan *commit* milik kolaborator tercatat rapi dengan identitas pengirimnya.
    ![Langkah 28 - Melihat riwayat commit kolaborator di GitHub](ss/28-github-collabolator-history-commit.png)

29. **Cek detail diff pada commit kolaborator:** Kolaborator maupun Owner dapat memeriksa baris kode yang ditambah atau dihapus langsung dari tampilan *diff* GitHub.
    ![Langkah 29 - Mengecek detail diff commit kolaborator](ss/29-github-collabolator-history-commit-chec-detail-diff.png)

30. **Mulai membuat Pull Request ke branch `main`:** Klik tombol **Compare & pull request** pada halaman GitHub untuk mengajukan penggabungan *branch* fitur ke `main`.
    ![Langkah 30 - Memulai pembuatan Pull Request ke branch main](ss/30-github-collabolator-creat-pull-request-ke%20-branc-main.png)

31. **Isi judul dan deskripsi Pull Request:** Pastikan arah penggabungan benar (`base: main` <- `compare: fitur/...`), lengkapi deskripsi perubahan, lalu klik **Create pull request**.
    ![Langkah 31 - Mengisi detail dan mengirim Pull Request ke main](ss/31-github-collabolator-creat-pull-request-ke%20-branc-main-2.png)

32. **Status Pull Request menunggu persetujuan (*waiting approve & merge*):** Karena *branch protection* aktif, tombol merge masih tertahan hingga ada minimal 1 persetujuan (*approval*) dari reviewer/Owner.
    ![Langkah 32 - Pull Request menunggu review dan approval Owner](ss/32-github-collabolator-creat-pull-request-ke%20-branc-main-2-waiting-approve-merge.png)

#### 3.2.4 Review, Approve, Merge ke Main, dan Auto Delete Branch

33. **Owner membuka Pull Request untuk melakukan review:** Pemilik repositori masuk ke tab **Pull requests** dan membuka PR yang diajukan kolaborator.
    ![Langkah 33 - Owner membuka Pull Request untuk review](ss/33-github-owner-branch-mainapprove-review-pull-request.png)

34. **Owner memeriksa perubahan kode (*Files changed*):** Owner meninjau baris kode yang diubah kolaborator untuk memastikan tidak ada bug atau *conflict*.
    ![Langkah 34 - Owner memeriksa detail perubahan kode pada PR](ss/34-github-owner-branch-mainapprove-review-pull-request-2.png)

35. **Owner memberikan persetujuan (*Approve*) pada review:** Klik **Review changes**, pilih **Approve**, beri komentar bila perlu, lalu klik **Submit review**.
    ![Langkah 35 - Owner menyetujui Pull Request](ss/35-github-owner-branch-mainapprove-review-pull-request-submit-merge.png)

36. **Pull Request siap di-merge ke `main`:** Setelah disetujui, indikator pemeriksaan berubah hijau dan tombol **Merge pull request** kini aktif.
    ![Langkah 36 - Pull Request siap di-merge ke branch main](ss/36-github-owner-branch-mainapprove-review-pull-request-submit-merge-ready-merger-main-branch.png)

37. **Proses merge ke `main` berhasil:** Owner menekan **Confirm merge** dan GitHub menampilkan status `Merged` berwarna ungu yang menandakan kode kolaborator resmi masuk ke `main`.
    ![Langkah 37 - Merge Pull Request ke main berhasil](ss/37-github-owner-branch-mainapprove-review-pull-request-submit-merge-ready-merger-main-branch-sukses.png)

38. **Aktifkan opsi penghapusan branch otomatis setelah merge:** Pada **Settings > General** bagian Pull Requests, aktifkan **Automatically delete head branches** agar *branch* fitur yang sudah selesai di-merge otomatis dibersihkan dan tidak menumpuk.
    ![Langkah 38 - Mengaktifkan auto-delete branch setelah PR di-merge](ss/38-github-owner-setting-pr-auto-delete-branch-after-success-merge.png)

39. **Verifikasi akhir pada branch `main`:** Cek isi `src/App.jsx` atau riwayat *commit* di `main` untuk memastikan perubahan dari kolaborator sudah tergabung sempurna.
    ![Langkah 39 - Verifikasi branch main sudah menerima hasil merge kontributor](ss/39-github-owner-chekc-branch-main-already-merge-from-contributor.png)

---

### 3.3 Bagian 3: Setup dan Jalankan CI

Bagian ini menjelaskan pembuatan pipeline **Continuous Integration (CI)** menggunakan GitHub Actions untuk mem-build aplikasi React/Node.js ke folder `dist/` dan menghasilkan *artifact* yang siap diunduh serta diuji di browser.

#### 3.3.1 Konfigurasi Workflow CI dan Script Build Node.js

40. **Buat file workflow `.github/workflows/ci.yaml`:** Definisikan nama workflow (`CI Build & Test`), pemicu (`pull_request` dan `push` ke branch `main`), serta langkah-langkah job `build-and-test` mulai dari checkout, setup Node.js 22, `npm install`, `npm run build`, hingga `actions/upload-artifact@v4` untuk folder `dist/`.
    ![Langkah 40 - Membuat file konfigurasi workflow ci.yaml](ss/40-github-owner-action-create-ci.png)

41. **Siapkan `package.json` dan script `build`:** Tambahkan dependensi `react` dan `react-dom` serta script `"build"` yang mengemas `src/App.jsx` menjadi output statis siap pakai (`bundle.js` dan `index.html`) di dalam folder `dist/`.
    ![Langkah 41 - Konfigurasi script build Node.js di package.json](ss/41-github-owner-action-create-ci-node-for-build-in-file-packedjson.png)

42. **Commit dan push konfigurasi CI ke repository:** Kirim file `.github/workflows/ci.yaml` dan `package.json` ke branch `main` agar GitHub Actions langsung mendeteksi dan menjalankan pipeline.
    ![Langkah 42 - Push konfigurasi CI dan package.json ke repository](ss/42-github-owner-action-create-ci-push-ke-repo.png)

43. **Pastikan file workflow sudah tampil di repository GitHub:** Cek direktori `.github/workflows` di halaman Code GitHub untuk memastikan `ci.yaml` sudah tersimpan di branch `main`.
    ![Langkah 43 - Verifikasi file workflow CI sudah berada di repository](ss/43-github-owner-action-ci-alread-on-repo.png)

#### 3.3.2 Eksekusi Pipeline CI, Artifact dist, dan Uji Lokal

44. **Pantau eksekusi workflow CI pada tab Actions:**
    - Masuk ke tab **Actions**, pilih workflow **CI Build & Test**, dan lihat status eksekusi *commit* terbaru bertanda centang hijau.
      ![Langkah 44a - Status sukses workflow CI Build & Test di tab Actions](ss/44-github-owner-action-ci-run-build-sampe-nodejs-program-to-dist-success.png)
    - Klik job `build-and-test` untuk memastikan seluruh langkah (`Checkout code`, `Setup Node.js`, `Install dependencies`, `Build application`, dan `Upload build artifact`) berjalan sukses.
      ![Langkah 44b - Rincian setiap step CI pada job build-and-test sukses](ss/44-github-owner-action-ci-run-build-sampe-nodejs-program-to-dist-success-2.png)

45. **Periksa ketersediaan artifact hasil build:** Pada bagian **Summary** workflow run, tersedia bagian **Artifacts** berisi paket `web-build-html` (hasil dari folder `dist/`) yang siap diunduh.
    ![Langkah 45 - Artifact web-build-html siap diunduh di ringkasan Actions](ss/45-github-owner-action-ci-run-build-sampe-nodejs-program-to-dist-success-and-arifitact-ready.png)

46. **Unduh artifact `web-build-html`:** Klik nama *artifact* untuk mengunduh file arsip hasil build ke komputer lokal guna verifikasi manual.
    ![Langkah 46 - Mengunduh artifact web-build-html dari GitHub Actions](ss/46-github-owner-action-ci-run-build-sampe-nodejs-program-to-dist-success-and-arifitact-ready-test-download.png)

47. **Ekstrak dan uji hasil build di browser:** Setelah diekstrak, folder berisi `bundle.js` dan `index.html`. Membuka `index.html` di browser menampilkan aplikasi **Demo Build, CI & CD** beserta fitur dari kolaborator dan tombol counter yang berfungsi normal.
    ![Langkah 47 - Pengujian file index.html hasil build CI di browser](ss/47-github-owner-action-ci-run-build-sampe-nodejs-program-to-dist-success-and-arifitact-ready-test-download-testing-open-in-browser.png)

---

### 3.4 Bagian 4: Setup dan Jalankan CD ke Vercel

Bagian ini membahas konfigurasi **Continuous Deployment (CD)** agar setiap pembaruan yang sukses di-build pada *branch* `main` otomatis ter-deploy ke server Vercel.

#### 3.4.1 Setup Project Vercel dan Deploy Awal

48. **Buka dashboard Vercel dan buat Project baru:** Masuk ke akun Vercel, klik **+ Create New**, lalu pilih **Project**.
    ![Langkah 48 - Memulai pembuatan project baru di dashboard Vercel](ss/48-github-auto-cd-use-vercel-server.png)

49. **Pilih opsi deploy folder statis pada halaman New Project:** Pada bagian bawah halaman *Import Git Repository*, pilih opsi unggah **folder** untuk melakukan setup awal proyek statis dari hasil build (`dist/`).
    ![Langkah 49 - Memilih opsi upload folder untuk setup awal di Vercel](ss/49-github-auto-cd-use-vercel-server-setup.png)

50. **Unggah folder hasil build dan beri nama project:** Pastikan file `bundle.js` dan `index.html` terdeteksi di area *Drop to Deploy*, isi **Project Name** (contoh: `web-build-html-test`), lalu klik **Deploy**.
    ![Langkah 50 - Konfirmasi file build dan penamaan project di Vercel](ss/50-github-auto-cd-use-vercel-server-setup-confirmation-deploy.png)

51. **Tunggu proses konfirmasi dan inisialisasi deployment:** Vercel memproses unggahan file statis dan menyiapkan URL deployment.
    ![Langkah 51 - Proses konfirmasi deploy awal ke server Vercel](ss/51-github-auto-cd-use-vercel-server-setup-confirmation-deploy-2.png)

52. **Deploy awal ke Production berhasil:** Halaman konfirmasi **Deployed to Production** muncul bersama pratinjau aplikasi dan tombol **Visit** serta **Continue to Project**.
    ![Langkah 52 - Konfirmasi deploy awal ke Vercel berhasil](ss/52-github-auto-cd-use-vercel-server-setup-confirmation-deploy-success.png)

53. **Uji aplikasi secara online melalui URL Vercel:** Buka domain Vercel yang terbentuk melalui browser untuk memastikan aplikasi sudah dapat diakses secara publik lewat internet.
    ![Langkah 53 - Pengujian aplikasi secara online di browser melalui URL Vercel](ss/53-github-auto-cd-use-vercel-server-setup-confirmation-deploy-success-test-ini-onlline-via-browser.png)

#### 3.4.2 Pengambilan Credentials dan GitHub Secrets

54. **Ambil Project ID dan Team/Org ID dari pengaturan Vercel:**
    - Buka **Project Settings > General** pada proyek `web-build-html-test`, lalu salin nilai **Project ID** (`prj_...`).
      ![Langkah 54a - Mengambil Project ID di pengaturan project Vercel](ss/54-github-auto-cd-use-vercel-server-setup-get-project-id.png)
    - Buka **Team Settings > General** pada akun/tim Vercel Anda, lalu salin nilai **Team ID** (`team_...`) untuk digunakan sebagai `VERCEL_ORG_ID`.
      ![Langkah 54b - Mengambil Team ID di pengaturan tim Vercel](ss/54-github-auto-cd-use-vercel-server-setup-get-team-id.png)

55. **Buka menu Tokens pada Account Settings Vercel:** Masuk ke pengaturan akun Vercel bagian **Tokens** untuk membuat kunci autentikasi CLI bagi GitHub Actions.
    ![Langkah 55 - Membuka halaman pembuatan API Token di Vercel](ss/55-github-auto-cd-use-vercel-server-setup-get-token.png)

56. **Buat dan salin Vercel Token:** Tentukan nama token, cakupan tim/scope, serta masa berlaku, lalu buat dan salin token tersebut dengan aman.
    ![Langkah 56 - Menyalin API Token Vercel yang baru dibuat](ss/56-github-auto-cd-use-vercel-server-setup-get-token-2.png)

57. **Simpan ketiga kredensial di GitHub Repository Secrets:** Pada repository GitHub, buka **Settings > Secrets and variables > Actions**, lalu tambahkan 3 *Repository secrets*:
    - `VERCEL_ORG_ID`
    - `VERCEL_PROJECT_ID`
    - `VERCEL_TOKEN`
    ![Langkah 57 - Menyimpan secrets Vercel di GitHub Repository Secrets](ss/57-github-auto-cd-use-vercel-save-secreat.png)

#### 3.4.3 Update Pipeline CD dan Verifikasi Auto Deploy

58. **Tambahkan step `Deploy to Vercel` di `.github/workflows/ci.yaml`:** Perbarui file workflow dengan langkah deployment yang hanya berjalan saat terjadi `push` (atau hasil *merge*) ke branch `main`, membaca secret `VERCEL_ORG_ID`, `VERCEL_PROJECT_ID`, serta menjalankan `npx --yes vercel deploy dist --prod --yes --token=${{ secrets.VERCEL_TOKEN }}`.
    ![Langkah 58 - Update script pipeline ci.yaml dengan step Deploy to Vercel](ss/58-github-auto-cd-update-pipe-script-deploy-to-vercel.png)

59. **Push perubahan dan pantau eksekusi Auto CD di GitHub Actions:** Setelah kode diperbarui dan di-push ke `main`, workflow **CI Build & Test** berjalan otomatis dan berakhir dengan status centang hijau.
    ![Langkah 59 - Pipeline CI/CD selesai dengan status sukses di GitHub Actions](ss/59-github-auto-cd-update-pipe-script-deploy-to-vercel-succes-deploy.png)

60. **Periksa log detail pada step `Deploy to Vercel`:** Buka detail job untuk melihat output Vercel CLI: proses upload folder `dist/`, build production, hingga muncul status `Aliased https://web-build-html-test.vercel.app` dan `Ready in 4s`.
    ![Langkah 60 - Detail log deployment sukses ke Vercel CLI di GitHub Actions](ss/60-github-auto-cd-update-pipe-script-deploy-to-vercel-succes-deploy-detail.png)

61. **Verifikasi pembaruan tampil otomatis di domain production Vercel:** Akses ulang `https://web-build-html-test.vercel.app` di browser; perubahan terbaru (penambahan karakter `x` pada judul fitur kolaborator) langsung tayang secara otomatis tanpa deploy manual.
    ![Langkah 61 - Verifikasi hasil Auto CD tampil sukses di website Vercel](ss/61-github-auto-cd-update-pipe-script-deploy-to-vercel-succes-deploy-succes-to-vercel.png)

---

## 4. Referensi Konfigurasi dan Catatan Folder Aktual

### 4.1 Ringkasan Konfigurasi Proyek

**1. `package.json`**

Script `build` memanfaatkan Node.js dan `esbuild` untuk menghasilkan aplikasi statis pada folder `dist/`:

```json
{
  "name": "github-ci-cd",
  "version": "1.0.0",
  "private": true,
  "dependencies": {
    "react": "^18.3.1",
    "react-dom": "^18.3.1"
  },
  "scripts": {
    "build": "node -e \"const fs = require('fs'), { execSync } = require('child_process'); fs.rmSync('dist', { recursive: true, force: true }); fs.mkdirSync('dist', { recursive: true }); fs.writeFileSync('dist/entry.jsx', 'import React from \\'react\\'; import { createRoot } from \\'react-dom/client\\'; import App from \\'../src/App.jsx\\'; createRoot(document.getElementById(\\'root\\')).render(<App />);'); execSync('npx --yes esbuild dist/entry.jsx --bundle --minify --outfile=dist/bundle.js --jsx=automatic', { stdio: 'inherit' }); fs.rmSync('dist/entry.jsx'); fs.writeFileSync('dist/index.html', '<!doctype html><html><head><meta charset=\\\"utf-8\\\"><title>Demo Build CI</title></head><body><div id=\\\"root\\\"></div><script src=\\\"./bundle.js\\\"></script></body></html>');\""
  }
}
```

**2. `.github/workflows/ci.yaml`**

Konfigurasi lengkap pipeline CI & CD (sesuai langkah 58 pada `ss/58-github-auto-cd-update-pipe-script-deploy-to-vercel.png`):

```yaml
name: CI Build & Test

on:
  pull_request:
    branches:
      - main
  push:
    branches:
      - main

jobs:
  build-and-test:
    runs-on: ubuntu-latest

    steps:
      - name: Checkout code
        uses: actions/checkout@v4

      - name: Setup Node.js
        uses: actions/setup-node@v4
        with:
          node-version: "22"

      - name: Install dependencies
        run: npm install

      - name: Build application
        run: npm run build

      - name: Upload build artifact
        uses: actions/upload-artifact@v4
        with:
          name: web-build-html
          path: dist/

      - name: Deploy to Vercel
        if: "github.event_name == 'push' && github.ref == 'refs/heads/main'"
        env:
          VERCEL_ORG_ID: ${{ secrets.VERCEL_ORG_ID }}
          VERCEL_PROJECT_ID: ${{ secrets.VERCEL_PROJECT_ID }}
        run: |
          rm -rf .git
          npx --yes vercel deploy dist --prod --yes --token=${{ secrets.VERCEL_TOKEN }}
```

> **Catatan keamanan YAML:** Pada file `.github/workflows/ci.yaml` lokal, pastikan baris `with:` pada step `Upload build artifact` tidak memiliki karakter tambahan agar sintaks YAML tetap valid saat dijalankan oleh GitHub Actions.

### 4.2 Catatan Penyesuaian Nama File di Folder ss

Berikut daftar penyesuaian antara penamaan referensi awal dengan nama file aktual di folder `design/` dan `ss/` agar seluruh gambar dapat tampil sempurna di Markdown:

1. **Folder `design/`:** Terdapat 2 gambar arsitektur berformat `.png`, yaitu `design/flow-source-code-ci-cd.png` dan `design/flow-pull-request.png`.
2. **Awal Bagian 2 (Nomor 9):** Pada instruksi awal tertulis `9-github-show-repository-dan-cek-perubahan.png`, sedangkan file aktual nomor 9 di folder `ss/` adalah `ss/9-github-set-branch-rules-require-pull.png`.
3. **Penomoran Ganda (22, 44, dan 54):** Terdapat dua file untuk masing-masing nomor berikut yang seluruhnya sudah disisipkan sesuai urutan proses aktual:
   - Nomor 22: `ss/22-github-collabolator-update-file-app-2.png` dan `ss/22-github-collabolator-update-file-add-and-commit.png`
   - Nomor 44: `ss/44-github-owner-action-ci-run-build-sampe-nodejs-program-to-dist-success.png` dan `ss/44-github-owner-action-ci-run-build-sampe-nodejs-program-to-dist-success-2.png`
   - Nomor 54: `ss/54-github-auto-cd-use-vercel-server-setup-get-project-id.png` dan `ss/54-github-auto-cd-use-vercel-server-setup-get-team-id.png`
4. **Spasi pada Nama File 30–32:** File `30-github-collabolator-creat-pull-request-ke -branc-main.png`, `31-github-collabolator-creat-pull-request-ke -branc-main-2.png`, dan `32-github-collabolator-creat-pull-request-ke -branc-main-2-waiting-approve-merge.png` memiliki spasi sebelum `-branc-main`. Pada path Markdown, spasi tersebut di-encode menjadi `%20` agar gambar tetap dirender dengan benar di GitHub maupun editor Markdown lainnya.
5. **Ejaan Nama File Aktual:** Beberapa file di folder `ss/` menggunakan ejaan asli pembuat dokumentasi (seperti `collabolator`, `colabolator`, `indentitas`, `creata`, `creat`, `chec`, `chekc`, `packedjson`, `alread`, `sampe`, `arifitact`, `onlline`, `secreat`, `succes`). Seluruh path di `README.md` telah disesuaikan persis dengan nama file aktual di dalam folder `ss/`.
