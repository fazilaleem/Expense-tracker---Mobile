CSS=open('ios27.py').read().split('CSS="""')[1].split('"""')[0]
CSS+="""
.kv{display:flex;justify-content:space-between;align-items:center;padding:9px 0;border-top:1px solid #3a3a3c;font-size:15px;color:#fff}
.kv:first-child{border-top:0}
.kv .k{color:#aeaeb2}
.type{font-size:11px;color:#8e8e93;margin-right:6px}
.icon2{display:inline-flex;width:22px;height:22px;border-radius:6px;background:#0a84ff;color:#fff;align-items:center;justify-content:center;font-size:13px;margin-right:8px;vertical-align:-3px}
"""
def phone(title, cards):
    return f'<div class="phone"><div class="top"><div class="back">‹</div><img src="logo.png">{title}</div>{cards}</div>'
sms_trigger='''<div class="card"><span class="x">✕</span><span style="color:#30d158">●</span> When I receive a message where <span class="more">›</span>
<div class="div"></div><span class="tok">Message</span> contains <span class="tok">BHD</span></div>'''
wallet_trigger='''<div class="card"><span class="x">✕</span><span style="color:#0a84ff">▬</span> When <span class="tok">Any Card</span> is tapped <span class="more">›</span></div>'''
url_card='''<div class="card"><span class="x">✕</span><span class="icon2">⇣</span>Get contents of <span class="tok ringg">https://script.google.com/macros/s/AKfy…/exec</span> <span class="more" style="transform:rotate(90deg)">›</span>
<div class="div"></div>
<div class="kv"><span class="k">Method</span><span class="tok">POST</span></div>
<div class="kv"><span class="k">Headers</span><span style="color:#8e8e93">none</span></div>
<div class="kv"><span class="k">Request Body</span><span class="tok">JSON</span></div></div>'''
def body(rows):
    out=''.join(f'<div class="kv"><span><span class="type">{t}</span><span class="k">{k}</span></span>{v}</div>' for t,k,v in rows)
    return f'<div class="card" style="font-size:15px"><div class="sm" style="margin-bottom:4px">Request Body fields</div>{out}</div>'
sms_body=body([('Text','k','<span class="tok">your secret key</span>'),
               ('Text','text','<span class="tok var ringg"><span class="i">💬</span>Message</span>'),
               ('Text','sender','<span class="tok var"><span class="i">💬</span>Sender</span>'),
               ('Text','bank','<span class="tok">KFH</span>'),
               ('Text','recordAs','<span class="tok">expense</span>')])
wallet_body=body([('Text','k','<span class="tok">your secret key</span>'),
                  ('Text','kind','<span class="tok">wallet</span>'),
                  ('Text','amount','<span class="tok var ringg"><span class="i">▬</span>Amount</span>'),
                  ('Text','merchant','<span class="tok var ringg"><span class="i">▬</span>Merchant</span>'),
                  ('Text','card','<span class="tok var"><span class="i">▬</span>Card</span>')])
cols=[
('<span class="good">1 · Bank SMS automation</span>', phone('Pocket Pulse SMS', sms_trigger+url_card),
 'Delete the old <b>Log Expense from Message</b> action (✕). Add <b>Get Contents of URL</b>, paste your <b>Web app URL</b> (the <b>/exec</b> address <b>without</b> ?k=). Tap <b>›</b>: Method <b>POST</b>, Request Body <b>JSON</b>.'),
('<span class="good">2 · SMS: Request Body fields</span>', phone('Pocket Pulse SMS', sms_body),
 'Tap <b>Add new field ▸ Text</b> for each. For <b>text</b> and <b>sender</b> tap the value ▸ <b>Select Variable</b> ▸ the trigger’s <b>Message</b> / <b>Sender</b> (solid blue tokens). <b>bank</b> is your label; <b>recordAs</b> = expense.'),
('<span class="good">3 · Apple Pay automation</span>', phone('Pocket Pulse Wallet', wallet_trigger+url_card),
 'Same action and URL. Method <b>POST</b>, Request Body <b>JSON</b>.'),
('<span class="good">4 · Wallet: Request Body fields</span>', phone('Pocket Pulse Wallet', wallet_body),
 '<b>kind</b> = wallet. <b>amount</b>, <b>merchant</b>, <b>card</b> = the Wallet trigger’s variables (Select Variable).'),
]
html=f'''<!doctype html><html><head><meta charset="utf-8"><style>{CSS}</style></head><body>
<h1><img src="logo.png">iPhone Shortcuts ▸ send to Pocket Pulse (Google Sheet)</h1>
<div class="sub">Each automation now <b>posts the SMS / payment to your Pocket Pulse web app</b>. The old iPhone app isn’t needed any more. Use one automation with <b>Message contains BHD</b> (catches every bank) or keep one per bank with its own <b>bank</b> label.</div>
<div class="row">{''.join(f'<div class="col"><div class="label">{l}</div>{p}<div class="cap">{c}</div></div>' for l,p,c in cols)}</div>
<div class="note"><b>Test:</b> ask someone to text you <b>BHD 0.100 has been debited from your account at TEST SHOP</b> → it appears in Pocket Pulse within seconds. &nbsp; <b>Keep:</b> Settings ▸ Notifications ▸ Shortcuts ▸ Allow Notifications <b>on</b> (untick Lock Screen / Notification Centre / Banners to hide them). &nbsp; <b>Private:</b> the secret key lets anyone add entries – don’t share screenshots showing it.</div>
<div class="disc">Illustration based on your iOS 27.2 screens – exact labels may differ slightly. Your URL and key are on the Pocket Pulse web app ▸ Settings ▸ iPhone Shortcut.</div>
</body></html>'''
open('5-web-shortcut.html','w').write(html)
