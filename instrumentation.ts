export async function register() {
  if (process.env.NEXT_RUNTIME==='nodejs' && process.env.INQUIRY_NOTIFY_ENABLED==='true') {
    const {startNotificationWorker}=await import('./lib/inquiry-notifications');
    startNotificationWorker();
  }
}
