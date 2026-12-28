import type { ReactNode } from "react";

import { fmtDate, fmtMoney, fmtRange, round2 } from "@/lib/acct/dates";
import { docView, entityName, findPartner } from "@/lib/acct/engine";
import { useDemo } from "@/lib/acct/store";
import type { Doc } from "@/lib/acct/types";

function BankRow({ label, children }: { label: string; children: ReactNode }) {
  return <div className="invoice-bank-row"><span>{label}</span><strong>{children}</strong></div>;
}

/** Buyer invoice paper layout. All issuer and payment details remain fictional. */
export function InvoiceSheet({ doc }: { doc: Doc }) {
  const { state } = useDemo();
  const partner = findPartner(state, doc.partnerId);
  const view = docView(state, doc);
  const issuer = entityName(state, doc.entityId);
  const money = (n: number) => fmtMoney(n, doc.currency);
  const subtotal = round2(doc.lines.reduce((sum, line) => sum + line.amount, 0));
  return (
    <article className="print-sheet buyer-invoice" aria-label={`Invoice paper · ${doc.number}`}>
      <header className="invoice-heading">
        <div>
          <div className="invoice-wordmark">Wovo<span>ACCOUNTING · DEMO</span></div>
          <div className="invoice-issuer">
            <div>{issuer}</div>
            <div>100 Demo Street, Suite 200</div>
            <div>Example City, CA 90000 USA</div>
            <div>+1 (555) 010-0196</div>
            <div className="invoice-blue">finance@wovo.example</div>
          </div>
        </div>
        <div className="invoice-title"><h2>INVOICE</h2><div>{doc.number}</div></div>
      </header>
      <section className="invoice-addresses">
        <div className="invoice-bill-to">
          <div className="invoice-label">BILL TO</div>
          <h3>{partner?.legalName ?? doc.partnerId}</h3>
          <div className="invoice-muted invoice-address">{partner?.address}</div>
          <div className="invoice-muted">{partner?.contact.email}</div>
        </div>
        <div className="invoice-dates">
          <div><span>ISSUED</span><strong>{fmtDate(doc.issueDate)}</strong></div>
          <div><span>TERMS</span><strong>{doc.termsLabel}</strong></div>
          <div><span>DUE DATE</span><strong className="invoice-blue">{fmtDate(doc.dueDate)}</strong></div>
        </div>
      </section>
      <table className="invoice-lines">
        <thead><tr><th>DESCRIPTION</th><th>QTY</th><th>RATE</th><th>AMOUNT</th></tr></thead>
        <tbody>{doc.lines.map((line, i) => (
          <tr key={i}>
            <td>{line.description}{doc.periodStart && doc.periodEnd ? <small>{fmtRange(doc.periodStart, doc.periodEnd)}</small> : null}</td>
            <td>{line.qty}</td><td>{money(line.rate)}</td><td>{money(line.amount)}</td>
          </tr>
        ))}</tbody>
      </table>
      <section className="invoice-totals" aria-label="Invoice totals">
        <div><span>SUBTOTAL</span><strong>{money(subtotal)}</strong></div>
        {doc.adjustments ? <div><span>ADJUSTMENTS</span><strong>{money(doc.adjustments)}</strong></div> : null}
        {doc.discount ? <div><span>DISCOUNT</span><strong>−{money(doc.discount)}</strong></div> : null}
        <div><span>TAX ({doc.taxRate}%)</span><strong>{money(doc.tax)}</strong></div>
        <div><span>AMOUNT PAID</span><strong>{money(view.paid)}</strong></div>
        {view.memoNet ? <div><span>{view.memoNet < 0 ? "CREDIT MEMOS" : "DEBIT MEMOS"}</span><strong>{money(view.memoNet)}</strong></div> : null}
        <div className="invoice-total-due"><span>TOTAL DUE ({doc.currency})</span><strong>{money(view.balance)}</strong></div>
      </section>
      <section className="invoice-bank" aria-label="Demo bank account details">
        <h4>BANK ACCOUNT DETAILS <span>· FICTIONAL / NOT PAYABLE</span></h4>
        <h5>PAYMENT VIA PAYPAL</h5>
        <div className="invoice-bank-columns"><div>
          <BankRow label="ACCOUNT NAME">{issuer}</BankRow>
          <BankRow label="PAYPAL EMAIL">payments@wovo.example</BankRow>
        </div></div>
        <h5>PAYMENT VIA ACH</h5>
        <div className="invoice-bank-columns">
          <div><BankRow label="BANK NAME">Example National Bank (demo)</BankRow><BankRow label="ACCOUNT NUMBER">DEMO-ACH-0000</BankRow></div>
          <div><BankRow label="ACCOUNT NAME">{issuer}</BankRow><BankRow label="ROUTING NUMBER">DEMO-ROUTING</BankRow></div>
        </div>
        <BankRow label="BANK ADDRESS">100 Example Avenue, Example City, CA 90000</BankRow>
        <h5>PAYMENT VIA WIRE TRANSFER</h5>
        <div className="invoice-bank-columns">
          <div><BankRow label="BANK NAME">Example Commercial Bank (demo)</BankRow><BankRow label="ROUTING (ACH)">DEMO-ACH</BankRow><BankRow label="ROUTING (WIRES)">DEMO-WIRE</BankRow><BankRow label="SWIFT CODE (FOREIGN)">DEMO-FOREIGN</BankRow></div>
          <div><BankRow label="ACCOUNT NAME">{issuer}</BankRow><BankRow label="ACCOUNT NUMBER">DEMO-WIRE-0000</BankRow><BankRow label="SWIFT CODE (USD)">DEMO-USD</BankRow></div>
        </div>
        <BankRow label="BANK ADDRESS (WIRE SENT IN U.S. DOLLARS)">200 Demo Avenue, Example City, NY 10000</BankRow>
        <BankRow label="BANK ADDRESS (WIRE SENT IN FOREIGN CURRENCY)">300 Sample Street, Example City, CA 90000</BankRow>
        <p className="invoice-payment-note">Please include the invoice number in your payment reference. Payment is due within the stated terms.</p>
      </section>
      {doc.notes ? <p className="invoice-notes">Notes: {doc.notes}</p> : null}
      <footer className="invoice-demo-note">DEMO — Fictional invoice and payment details. Nothing sent. No payment requested or accepted.</footer>
    </article>
  );
}
