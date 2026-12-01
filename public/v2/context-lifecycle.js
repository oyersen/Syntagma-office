// Browser WebGL lifecycle only; the renderer owns its context restoration.
export function bindContextLifecycle(canvas,{onChange=()=>{}}={}){
 let state='ready',disposed=false;
 function change(next){if(disposed||next===state)return;state=next;onChange(state);}
 function lost(event){if(disposed)return;event.preventDefault();change('lost');}
 function restored(){if(!disposed&&state==='lost')change('ready');}
 canvas.addEventListener('webglcontextlost',lost);
 canvas.addEventListener('webglcontextrestored',restored);
 return {get state(){return state;},destroy(){if(disposed)return;disposed=true;canvas.removeEventListener('webglcontextlost',lost);canvas.removeEventListener('webglcontextrestored',restored);}};
}
export function canRender({context='ready',officeVisible,documentHidden,width,height}){
 return context==='ready'&&Boolean(officeVisible)&&!documentHidden&&width>0&&height>0;
}
