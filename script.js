// script.js (Versi dengan Pengingat Berulang)

document.addEventListener('DOMContentLoaded', () => {
    // --- Elemen Form ---
    const form = document.getElementById('reminder-form');
    const reminderText = document.getElementById('reminder-text');
    const reminderType = document.getElementById('reminder-type');
    
    // --- Kontainer Opsi ---
    const onceOptions = document.getElementById('once-options');
    const recurringOptions = document.getElementById('recurring-options');
    const weeklyOptions = document.getElementById('weekly-options');
    
    // --- Input Waktu & Tanggal ---
    const onceDateTime = document.getElementById('reminder-datetime');
    const recurringTime = document.getElementById('reminder-time');
    
    const reminderList = document.getElementById('reminder-list');
    let reminders = JSON.parse(localStorage.getItem('reminders')) || [];
    let swRegistration = null;

    // --- Pendaftaran Service Worker ---
    if ('serviceWorker' in navigator) {
        navigator.serviceWorker.register('sw.js')
            .then(swReg => {
                console.log('Service Worker berhasil didaftarkan:', swReg);
                swRegistration = swReg;
            })
            .catch(error => console.error('Pendaftaran Service Worker gagal:', error));
    }
    Notification.requestPermission();

    // --- Fungsi untuk menampilkan UI berdasarkan tipe pengingat ---
    reminderType.addEventListener('change', () => {
        if (reminderType.value === 'once') {
            onceOptions.style.display = 'block';
            recurringOptions.style.display = 'none';
        } else {
            onceOptions.style.display = 'none';
            recurringOptions.style.display = 'block';
            if (reminderType.value === 'weekly') {
                weeklyOptions.style.display = 'block';
            } else {
                weeklyOptions.style.display = 'none';
            }
        }
    });

    // --- Fungsi untuk memicu notifikasi ---
    function triggerPushNotification(title, body) {
        if (swRegistration) {
            swRegistration.showNotification(title, { body: body, icon: 'icon.png' });
        } else {
            new Notification(title, { body }); // Fallback
        }
    }

    // --- Fungsi untuk merender daftar pengingat ---
    function renderReminders() {
        reminderList.innerHTML = '';
        reminders.forEach(reminder => {
            const li = document.createElement('li');
            let description = '';
            if (reminder.type === 'once') {
                description = `(Sekali) pada ${new Date(reminder.datetime).toLocaleString()}`;
            } else if (reminder.type === 'daily') {
                description = `(Setiap Hari) jam ${reminder.time}`;
            } else if (reminder.type === 'weekly') {
                description = `(Mingguan, hari: ${reminder.days.join(', ')}) jam ${reminder.time}`;
            }
            li.textContent = `${reminder.text} ${description}`;
            
            const deleteBtn = document.createElement('button');
            deleteBtn.textContent = 'Hapus';
            deleteBtn.onclick = () => {
                reminders = reminders.filter(r => r.id !== reminder.id);
                updateStorageAndRender();
            };
            li.appendChild(deleteBtn);
            reminderList.appendChild(li);
        });
    }

    function updateStorageAndRender() {
        localStorage.setItem('reminders', JSON.stringify(reminders));
        renderReminders();
    }

    // --- LOGIKA UTAMA: Pengecekan Pengingat ---
    setInterval(() => {
        const now = new Date();
        const todayStr = now.toISOString().split('T')[0]; // Format: '2025-08-04'
        const currentTimeStr = now.toTimeString().substring(0, 5); // Format: '07:50'
        const currentDay = now.toLocaleDateString('en-US', { weekday: 'long' }).toLowerCase(); // 'monday'

        reminders.forEach(reminder => {
            // Cek apakah sudah waktunya notifikasi
            let timeMatch = false;
            if (reminder.type === 'once') {
                // Untuk 'sekali', cek tanggal dan waktu lengkap
                const reminderDateTime = new Date(reminder.datetime);
                if (reminderDateTime.toISOString().split('T')[0] === todayStr &&
                    reminderDateTime.toTimeString().substring(0, 5) === currentTimeStr) {
                    timeMatch = true;
                }
            } else {
                // Untuk 'berulang', hanya cek jam
                if (reminder.time === currentTimeStr) {
                    timeMatch = true;
                }
            }

            if (!timeMatch) return;

            // Cek apakah sudah pernah dipicu hari ini (untuk pengingat berulang)
            const lastTriggerDate = reminder.lastTriggered ? new Date(reminder.lastTriggered).toISOString().split('T')[0] : null;
            if (reminder.type !== 'once' && lastTriggerDate === todayStr) {
                return; // Sudah dipicu hari ini, lewati.
            }

            // Tentukan apakah notifikasi harus dikirim sekarang
            let shouldTrigger = false;
            if (reminder.type === 'once') {
                shouldTrigger = true;
            } else if (reminder.type === 'daily') {
                shouldTrigger = true;
            } else if (reminder.type === 'weekly' && reminder.days.includes(currentDay)) {
                shouldTrigger = true;
            }
            
            if (shouldTrigger) {
                triggerPushNotification('Waktunya!', reminder.text);
                // Tandai sudah dipicu
                reminder.lastTriggered = now.getTime();
                // Jika tipenya 'once', hapus setelah notifikasi
                if (reminder.type === 'once') {
                    reminders = reminders.filter(r => r.id !== reminder.id);
                }
                updateStorageAndRender();
            }
        });
    }, 30000); // Cek setiap 30 detik

    // --- Event listener untuk form submit ---
    form.addEventListener('submit', (e) => {
        e.preventDefault();
        const newReminder = {
            id: Date.now(),
            text: reminderText.value,
            type: reminderType.value,
            lastTriggered: null
        };

        if (newReminder.type === 'once') {
            if (!onceDateTime.value) {
                alert('Harap tentukan tanggal dan waktu!');
                return;
            }
            newReminder.datetime = onceDateTime.value;
        } else { // daily or weekly
            if (!recurringTime.value) {
                alert('Harap tentukan jam!');
                return;
            }
            newReminder.time = recurringTime.value;
            if (newReminder.type === 'weekly') {
                const selectedDays = Array.from(document.querySelectorAll('#weekly-options input:checked')).map(cb => cb.value);
                if (selectedDays.length === 0) {
                    alert('Harap pilih minimal satu hari untuk pengingat mingguan!');
                    return;
                }
                newReminder.days = selectedDays;
            }
        }

        reminders.push(newReminder);
        updateStorageAndRender();
        form.reset();
        // Reset tampilan form ke default
        reminderType.dispatchEvent(new Event('change'));
        alert('Pengingat berhasil ditambahkan!');
    });

    // --- Inisialisasi saat halaman dimuat ---
    renderReminders();
    reminderType.dispatchEvent(new Event('change')); // Atur tampilan form awal
    // Di dalam file script.js

// script.js (Versi Final dengan Debugging)

document.addEventListener('DOMContentLoaded', () => {
    // --- Elemen Form dan lainnya (tetap sama) ---
    const form = document.getElementById('reminder-form');
    const reminderText = document.getElementById('reminder-text');
    const reminderType = document.getElementById('reminder-type');
    const onceOptions = document.getElementById('once-options');
    const recurringOptions = document.getElementById('recurring-options');
    const weeklyOptions = document.getElementById('weekly-options');
    const onceDateTime = document.getElementById('reminder-datetime');
    const recurringTime = document.getElementById('reminder-time');
    const reminderList = document.getElementById('reminder-list');
    
    let reminders = JSON.parse(localStorage.getItem('reminders')) || [];
    let swRegistration = null;

    // --- Pendaftaran Service Worker ---
    if ('serviceWorker' in navigator) {
        navigator.serviceWorker.register('sw.js')
            .then(swReg => {
                console.log('Service Worker berhasil didaftarkan:', swReg);
                swRegistration = swReg;
            })
            .catch(error => console.error('Pendaftaran Service Worker gagal:', error));
    }
    Notification.requestPermission(status => {
        console.log('Status Izin Notifikasi:', status);
    });

    // --- Fungsi untuk memicu notifikasi ---
    function triggerPushNotification(title, body) {
        console.log("1. Mencoba memicu notifikasi...");

        // Mainkan suara dari elemen audio di HTML
        const customSound = document.getElementById('notification-sound');
        if (customSound) {
            customSound.play().catch(error => console.error("Gagal memutar suara:", error));
            console.log("2. Suara seharusnya diputar.");
        }

        // Pastikan izin telah diberikan
        if (Notification.permission !== 'granted') {
            console.warn("3. Peringatan: Izin notifikasi belum diberikan.");
            return;
        }

        const options = {
            body: body,
            icon: 'icon.png',
            vibrate: [100, 50, 100]
            // Kita hapus 'silent: true' karena pemutaran suara sudah manual
        };

        // Tampilkan notifikasi melalui Service Worker jika memungkinkan
        if (swRegistration) {
            console.log("4. Menampilkan notifikasi melalui Service Worker.");
            swRegistration.showNotification(title, options)
                .catch(err => console.error("Error saat menampilkan notifikasi SW:", err));
        } else {
            console.warn("5. Peringatan: Service Worker tidak siap, menggunakan fallback new Notification().");
            try {
                new Notification(title, options);
            } catch (err) {
                console.error("Error saat fallback new Notification():", err);
            }
        }
    }

    // --- Sisa fungsi lainnya (renderReminders, updateStorageAndRender, setInterval, form submit) tetap sama persis seperti sebelumnya ---
    // ... (Tidak perlu menyalin ulang sisa kode dari file script.js Anda, biarkan apa adanya) ...
});
});
