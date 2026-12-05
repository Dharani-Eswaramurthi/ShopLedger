// Date utilities for ShopLedger (Indian DD/MM/YYYY format)

function pad2(n) {
  return ('0' + n).slice(-2);
}

exports.today = function () {
  var d = new Date();
  return pad2(d.getDate()) + '/' + pad2(d.getMonth() + 1) + '/' + d.getFullYear();
};

// Accepts DD/MM/YYYY or YYYY-MM-DD and returns a sortable calendar date.
exports.normalizeDateKey = function (str) {
  var s = String(str || '').trim().replace(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/, '$3-$2-$1');
  var parts = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(s);
  if (!parts) return '';

  var key = parts[1] + '-' + pad2(parts[2]) + '-' + pad2(parts[3]);
  var date = new Date(key + 'T00:00:00Z');
  return !isNaN(date.getTime()) && date.toISOString().slice(0, 10) === key ? key : '';
};

exports.getFiscalYear = function (dateStr) {
  var key = exports.normalizeDateKey(dateStr);
  if (!key) return 'FY21-22';
  var month = Number(key.slice(5, 7));
  var year = Number(key.slice(0, 4));
  if (month >= 4) {
    return 'FY' + String(year).slice(-2) + '-' + String(year + 1).slice(-2);
  }
  return 'FY' + String(year - 1).slice(-2) + '-' + String(year).slice(-2);
};
