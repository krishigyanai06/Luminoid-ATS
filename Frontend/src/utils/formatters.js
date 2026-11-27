/**
 * Format bytes to a human-readable file size string.
 * @param {number} bytes 
 * @param {number} decimals 
 * @returns {string}
 */
export const formatBytes = (bytes, decimals = 2) => {
  if (!bytes || bytes === 0) return '0 Bytes';
  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
};

/**
 * Format an ISO date string to a human-readable date and time.
 * @param {string} isoString 
 * @returns {string}
 */
export const formatDateTime = (isoString) => {
  if (!isoString) return 'Unknown date';
  const date = new Date(isoString);
  
  if (isNaN(date.getTime())) return 'Unknown date';
  
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
};
