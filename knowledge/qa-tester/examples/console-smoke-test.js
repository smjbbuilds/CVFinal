// Paste in DevTools on the live site after "OpenCV.js ready".
document.querySelector('[data-sample*="washers"]').click();
setTimeout(() => console.log('washers count =', document.getElementById('count').textContent, '(expect 26)'), 3000);
