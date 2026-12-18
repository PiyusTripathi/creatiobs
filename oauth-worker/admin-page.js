export const adminPage = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>Creatiobs Journal Admin</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#f5f5f6;color:#202124;font:16px/1.5 system-ui,sans-serif}main{max-width:850px;margin:32px auto;padding:24px;background:white;border-radius:16px}h1{margin:0}label{display:block;font-weight:600;margin:14px 0}input,textarea,select,button{font:inherit}input,textarea,select{display:block;width:100%;border:1px solid #ccc;border-radius:8px;padding:10px;margin-top:5px}button{border:0;border-radius:8px;background:#dc2035;color:white;padding:10px 18px;cursor:pointer}button.secondary{background:#eee;color:#222}#status{white-space:pre-wrap}#entries{display:flex;gap:8px;flex-wrap:wrap}small{color:#555}
</style></head><body><main><h1>Journal Admin</h1><p>Write and publish Creatiobs articles.</p>
<h2>Published articles</h2><div id="entries"></div><button class="secondary" id="new">New article</button>
<form id="editor">
<label>SEO title<input name="title" required maxlength="160"></label>
<label>Search description<textarea name="description" required maxlength="320" rows="3"></textarea></label>
<label>Article heading<input name="heading" required maxlength="200"></label>
<label>Category<select name="category"><option>Graphic Design</option><option>Video Editing</option><option>UI/UX</option><option>Career</option></select></label>
<label>Author<input name="author" required value="Creatiobs Team"></label>
<label>Published date<input type="date" name="date" required></label>
<label>Featured image<input name="photo" type="file" accept="image/jpeg,image/png,image/webp"><small>JPG, PNG or WebP, up to 2 MB.</small></label>
<label>Image description<input name="imageAlt"></label>
<label>Article content (Markdown)<textarea name="body" required rows="16"></textarea></label>
<button type="submit">Publish article</button> <button type="button" class="secondary" id="delete" hidden>Delete article</button>
</form><p id="status" role="status"></p></main>
<script>
const form=document.querySelector('#editor'), statusBox=document.querySelector('#status'), entries=document.querySelector('#entries'), del=document.querySelector('#delete');
let current=null;
const api=async(path,method='GET',body)=>{const r=await fetch('/api/'+path,{method,headers:body?{'Content-Type':'application/json'}:{},...(body?{body:JSON.stringify(body)}:{})});const d=await r.json();if(!r.ok)throw Error(d.error||'Request failed');return d};
const reset=()=>{current=null;form.reset();form.elements.date.value=new Date().toISOString().slice(0,10);del.hidden=true};
const refresh=async()=>{const list=await api('articles');entries.replaceChildren();for(const item of list){const b=document.createElement('button');b.type='button';b.className='secondary';b.textContent=item.slug;b.onclick=()=>load(item.slug);entries.append(b)}};
const load=async slug=>{try{const d=await api('articles/'+slug);const m=d.content.match(/^---\\n([\\s\\S]*?)\\n---\\n([\\s\\S]*)$/);if(!m)throw Error('Cannot read article');const fields={};for(const line of m[1].split('\\n')){const i=line.indexOf(':');if(i<0)continue;const key=line.slice(0,i),v=line.slice(i+1).trim();try{fields[key]=JSON.parse(v)}catch{fields[key]=v.replace(/^['"]|['"]$/g,'')}}reset();for(const key of ['title','description','heading','category','author','date'])if(fields[key])form.elements[key].value=fields[key];form.elements.body.value=m[2].trim();form.elements.imageAlt.value=fields.image_alt||'';current={slug,sha:d.sha,image:fields.image};del.hidden=false;statusBox.textContent='Editing '+slug}catch(e){statusBox.textContent=e.message}};
document.querySelector('#new').onclick=()=>{reset();statusBox.textContent='New article'};
form.onsubmit=async e=>{e.preventDefault();try{statusBox.textContent='Publishing…';const d=Object.fromEntries(new FormData(form));const photo=form.elements.photo.files[0];delete d.photo;if(photo){if(photo.size>2097152)throw Error('Image exceeds 2 MB');d.image=await new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=reject;r.readAsDataURL(photo)})}if(current){d.slug=current.slug;d.sha=current.sha;d.existingImage=current.image}const result=await api('articles','POST',d);reset();await refresh();statusBox.textContent='Published '+result.slug+'. Website deployment may take a few minutes.'}catch(e){statusBox.textContent=e.message}};
del.onclick=async()=>{if(!current||!confirm('Delete this article?'))return;try{await api('articles/'+current.slug,'DELETE',{sha:current.sha});reset();await refresh();statusBox.textContent='Article deleted.'}catch(e){statusBox.textContent=e.message}};
reset();refresh().catch(e=>statusBox.textContent=e.message);
</script></body></html>`;
