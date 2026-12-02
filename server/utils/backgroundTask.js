const { waitUntil } = require("@vercel/functions");

const ALLOWED_TASKS = new Set([
  "forgot-password",
  "resend-verification",
]);

function scheduleBackgroundTask(taskName, task) {
  if (!ALLOWED_TASKS.has(taskName)) {
    throw new Error("Invalid background task name");
  }

  if (typeof task !== "function") {
    throw new TypeError("Invalid background task");
  }

  // Pekerjaan dijalankan secara asynchronous.
  const promise = Promise.resolve()
    .then(task)
    .catch(() => {
      // Jangan mencetak objek error, token,
      // password, email, atau credential.
      console.error(
        `[BackgroundTask] ${taskName} failed`,
      );
    });

  // Pertahankan lifecycle pada Vercel.
  if (process.env.VERCEL === "1") {
    waitUntil(promise);
  }

  // Promise dapat digunakan oleh automated test
  // untuk menunggu penyelesaian task.
  return promise;
}

module.exports = {
  scheduleBackgroundTask,
};
