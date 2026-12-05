var assert = require('node:assert/strict');
var test = require('node:test');
var inventory = require('../lib/inventory');
var invoice = require('../lib/invoice');
var ledger = require('../lib/ledger');
var orders = require('../lib/orders');
var pricing = require('../lib/pricing');
var reports = require('../lib/reports');

test('checkout and invoices apply discounts before GST on mixed HSN slabs', function () {
  var items = [
    { hsn: '1006', price: 600, qty: 1 },
    { hsn: '0405', price: 400, qty: 1 }
  ];
  var order = { items: items, coupon: 'SAVE10' };
  var checkout = pricing.computeTotals(items, order.coupon);
  var figures = invoice.computeInvoiceFigures(order);

  assert.equal(checkout.total, 970.2);
  assert.equal(figures.discount, 100);
  assert.equal(figures.tax, 70.2);
  assert.equal(figures.total, checkout.total);
  assert.deepEqual(figures.rows.map(function (row) {
    return [row.gstPercent, row.lineTax];
  }), [[5, 27], [12, 43.2]]);
});

test('printable invoice respects the SAVE10 cap', function () {
  var order = {
    id: 1,
    items: [{ name: 'Demo rice', hsn: '1006', price: 2000, qty: 1 }],
    coupon: 'SAVE10',
    total: 1942.5
  };
  var figures = invoice.computeInvoiceFigures(order);
  var html = invoice.render(order);

  assert.equal(figures.discount, 150);
  assert.equal(figures.tax, 92.5);
  assert.equal(figures.total, 1942.5);
  assert.match(html, /₹1942\.50/);
  assert.doesNotMatch(html, /Accountant Reconciliation Notice/);
});

test('GST reconciliation still flags a genuine mismatch', function () {
  var order = {
    id: 1,
    items: [{ hsn: '1006', price: 100, qty: 1 }],
    subtotal: 100,
    discount: 0,
    tax: 5,
    total: 105
  };
  assert.equal(reports.getGstReconciliation({ orders: [order] }).mismatchCount, 0);
  order.tax = 6;
  assert.equal(reports.getGstReconciliation({ orders: [order] }).mismatchCount, 1);
});

test('orders sort by calendar date and include both date-range endpoints', function () {
  var db = { orders: [
    { id: 1, date: '28/12/2021' },
    { id: 2, date: '05/01/2022' },
    { id: 3, date: '30/01/2022' },
    { id: 4, date: '15/03/2022' },
    { id: 5, date: '2022-03-15' }
  ] };
  function orderIds(list) {
    return list.map(function (order) { return order.id; });
  }

  assert.deepEqual(orderIds(orders.list(db)), [5, 4, 3, 2, 1]);
  assert.deepEqual(orderIds(orders.list(db, {
    from: '2021-12-28',
    to: '05/01/2022'
  })), [2, 1]);
  assert.deepEqual(orderIds(db.orders), [1, 2, 3, 4, 5]);
});

test('a string settlement updates the balance and receipt with a numeric amount', function () {
  var db = {
    customers: [{ id: 1, openingBalance: 350, totalBilled: 2082.01, totalSettled: 1200 }],
    nextSettlementId: 1
  };
  var result = ledger.recordSettlement(db, 1, '500');

  assert.equal(result.ok, true);
  assert.equal(result.customer.totalSettled, 1700);
  assert.equal(result.customer.balance, 732.01);
  assert.equal(db.settlements[0].amount, 500);
});

test('invalid settlement amounts leave the ledger unchanged', function () {
  var db = { customers: [{ id: 1, totalSettled: 1200 }], nextSettlementId: 1 };
  var before = structuredClone(db);

  ['invalid', 'Infinity', 0, -1, [500]].forEach(function (amount) {
    assert.equal(ledger.recordSettlement(db, 1, amount).ok, false);
    assert.deepEqual(db, before);
  });
});

test('checkout allows the final sellable unit and counts duplicate lines together', function () {
  var products = [{ id: 1, stock: 4, reserved: 3 }];
  var line = { id: 1, qty: 1 };

  assert.equal(inventory.check(products, [line]).ok, true);
  assert.equal(inventory.check(products, [line, { id: '1', qty: 1 }]).ok, false);
  inventory.reserve(products, [line]);
  assert.equal(products[0].stock, 3);
  assert.equal(products[0].reserved, 3);
  assert.equal(inventory.getSellableStock(products[0]), 0);
});

test('pending Khata cancellation restores physical stock and reverses the debit once', function () {
  var db = {
    orders: [{
      id: 1, status: 'pending', paymentMode: 'khata', customerId: 1, total: 126,
      items: [{ id: 1, qty: 2 }, { id: 2, qty: 2 }]
    }],
    products: [{ id: 1, stock: 1, reserved: 0 }, { id: 2, stock: 22, reserved: 4 }],
    customers: [{ id: 1, totalBilled: 226, totalSettled: 20 }]
  };

  assert.equal(orders.cancel(db, 1).ok, true);
  assert.equal(db.orders[0].status, 'cancelled');
  assert.deepEqual(db.products, [{ id: 1, stock: 3, reserved: 0 }, { id: 2, stock: 24, reserved: 4 }]);
  assert.equal(db.customers[0].totalBilled, 100);
  assert.equal(db.customers[0].balance, 80);

  var after = structuredClone(db);
  assert.equal(orders.cancel(db, 1).ok, false);
  assert.deepEqual(db, after);
});
