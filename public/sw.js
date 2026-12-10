// Modo offline do Meu Treino
// Guarda só os arquivos do próprio app. Os GIFs do ExerciseDB NÃO são guardados
// (os termos de uso deles não permitem armazenar as mídias).
const CACHE = "meu-treino-v8";

// fotos de domínio público que já vêm no app (funcionam offline desde a instalação)
const FOTOS = ["/fotos/Ab_Crunch_Machine-0.jpg", "/fotos/Ab_Crunch_Machine-1.jpg", "/fotos/Adductor-0.jpg", "/fotos/Adductor-1.jpg", "/fotos/Ankle_Circles-0.jpg", "/fotos/Ankle_Circles-1.jpg", "/fotos/Arm_Circles-0.jpg", "/fotos/Arm_Circles-1.jpg", "/fotos/Barbell_Curl-0.jpg", "/fotos/Barbell_Curl-1.jpg", "/fotos/Barbell_Glute_Bridge-0.jpg", "/fotos/Barbell_Glute_Bridge-1.jpg", "/fotos/Barbell_Hip_Thrust-0.jpg", "/fotos/Barbell_Hip_Thrust-1.jpg", "/fotos/Barbell_Squat-0.jpg", "/fotos/Barbell_Squat-1.jpg", "/fotos/Bodyweight_Squat-0.jpg", "/fotos/Bodyweight_Squat-1.jpg", "/fotos/Bodyweight_Walking_Lunge-0.jpg", "/fotos/Bodyweight_Walking_Lunge-1.jpg", "/fotos/Cable_Crunch-0.jpg", "/fotos/Cable_Crunch-1.jpg", "/fotos/Cable_Seated_Lateral_Raise-0.jpg", "/fotos/Cable_Seated_Lateral_Raise-1.jpg", "/fotos/Cat_Stretch-0.jpg", "/fotos/Cat_Stretch-1.jpg", "/fotos/Dumbbell_One-Arm_Triceps_Extension-0.jpg", "/fotos/Dumbbell_One-Arm_Triceps_Extension-1.jpg", "/fotos/Dumbbell_Shoulder_Press-0.jpg", "/fotos/Dumbbell_Shoulder_Press-1.jpg", "/fotos/Dumbbell_Step_Ups-0.jpg", "/fotos/Dumbbell_Step_Ups-1.jpg", "/fotos/External_Rotation_with_Band-0.jpg", "/fotos/External_Rotation_with_Band-1.jpg", "/fotos/Face_Pull-0.jpg", "/fotos/Face_Pull-1.jpg", "/fotos/Flat_Bench_Lying_Leg_Raise-0.jpg", "/fotos/Flat_Bench_Lying_Leg_Raise-1.jpg", "/fotos/Good_Morning-0.jpg", "/fotos/Good_Morning-1.jpg", "/fotos/Hammer_Curls-0.jpg", "/fotos/Hammer_Curls-1.jpg", "/fotos/Hamstring_Stretch-0.jpg", "/fotos/Hamstring_Stretch-1.jpg", "/fotos/Hip_Circles_prone-0.jpg", "/fotos/Hip_Circles_prone-1.jpg", "/fotos/Incline_Dumbbell_Press-0.jpg", "/fotos/Incline_Dumbbell_Press-1.jpg", "/fotos/Kneeling_Hip_Flexor-0.jpg", "/fotos/Kneeling_Hip_Flexor-1.jpg", "/fotos/Leg_Extensions-0.jpg", "/fotos/Leg_Extensions-1.jpg", "/fotos/Leg_Press-0.jpg", "/fotos/Leg_Press-1.jpg", "/fotos/Lying_Leg_Curls-0.jpg", "/fotos/Lying_Leg_Curls-1.jpg", "/fotos/Machine_Bench_Press-0.jpg", "/fotos/Machine_Bench_Press-1.jpg", "/fotos/One-Arm_Dumbbell_Row-0.jpg", "/fotos/One-Arm_Dumbbell_Row-1.jpg", "/fotos/One-Legged_Cable_Kickback-0.jpg", "/fotos/One-Legged_Cable_Kickback-1.jpg", "/fotos/Pallof_Press-0.jpg", "/fotos/Pallof_Press-1.jpg", "/fotos/Plank-0.jpg", "/fotos/Plank-1.jpg", "/fotos/Reverse_Crunch-0.jpg", "/fotos/Reverse_Crunch-1.jpg", "/fotos/Reverse_Machine_Flyes-0.jpg", "/fotos/Reverse_Machine_Flyes-1.jpg", "/fotos/Seated_Cable_Rows-0.jpg", "/fotos/Seated_Cable_Rows-1.jpg", "/fotos/Seated_Calf_Raise-0.jpg", "/fotos/Seated_Calf_Raise-1.jpg", "/fotos/Seated_Leg_Curl-0.jpg", "/fotos/Seated_Leg_Curl-1.jpg", "/fotos/Side_Lateral_Raise-0.jpg", "/fotos/Side_Lateral_Raise-1.jpg", "/fotos/Single_Leg_Glute_Bridge-0.jpg", "/fotos/Single_Leg_Glute_Bridge-1.jpg", "/fotos/Split_Squat_with_Dumbbells-0.jpg", "/fotos/Split_Squat_with_Dumbbells-1.jpg", "/fotos/Standing_Calf_Raises-0.jpg", "/fotos/Standing_Calf_Raises-1.jpg", "/fotos/Stiff-Legged_Barbell_Deadlift-0.jpg", "/fotos/Stiff-Legged_Barbell_Deadlift-1.jpg", "/fotos/Straight-Arm_Pulldown-0.jpg", "/fotos/Straight-Arm_Pulldown-1.jpg", "/fotos/Thigh_Abductor-0.jpg", "/fotos/Thigh_Abductor-1.jpg", "/fotos/Thigh_Adductor-0.jpg", "/fotos/Thigh_Adductor-1.jpg", "/fotos/Triceps_Pushdown_-_Rope_Attachment-0.jpg", "/fotos/Triceps_Pushdown_-_Rope_Attachment-1.jpg", "/fotos/Wide-Grip_Lat_Pulldown-0.jpg", "/fotos/Wide-Grip_Lat_Pulldown-1.jpg"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(["/", "/manifest.json", ...FOTOS])));
  self.skipWaiting();
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys().then((nomes) => Promise.all(nomes.filter((n) => n !== CACHE).map((n) => caches.delete(n))))
  );
  self.clients.claim();
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);

  if (url.origin !== location.origin) return;

  // Páginas: tenta a internet primeiro, senão usa a cópia salva
  if (req.mode === "navigate") {
    e.respondWith(
      fetch(req)
        .then((res) => {
          const copia = res.clone();
          caches.open(CACHE).then((c) => c.put("/", copia));
          return res;
        })
        .catch(() => caches.match("/"))
    );
    return;
  }

  // Arquivos do app: usa a cópia salva e guarda o que for novo
  e.respondWith(
    caches.match(req).then(
      (salvo) =>
        salvo ||
        fetch(req).then((res) => {
          if (res.ok) {
            const copia = res.clone();
            caches.open(CACHE).then((c) => c.put(req, copia));
          }
          return res;
        })
    )
  );
});
