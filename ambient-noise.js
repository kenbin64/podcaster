/* Local, sampled spectral noise reduction. No microphone request, network or audio files here. */
(function(root){
  'use strict';
  const N=1024,H=N/2;
  // In-place radix-2 FFT. Inverse returns the original scale.
  function fft(re,im,inverse=false){
    const n=re.length;
    for(let i=1,j=0;i<n;i++){let b=n>>1;for(;j&b;b>>=1)j^=b;j^=b;if(i<j){[re[i],re[j]]=[re[j],re[i]];[im[i],im[j]]=[im[j],im[i]];}}
    for(let len=2;len<=n;len*=2){const a=(inverse?2:-2)*Math.PI/len,cr=Math.cos(a),ci=Math.sin(a);
      for(let i=0;i<n;i+=len){let wr=1,wi=0;for(let j=0;j<len/2;j++){const p=i+j,q=p+len/2,r=re[q]*wr-im[q]*wi,s=re[q]*wi+im[q]*wr;re[q]=re[p]-r;im[q]=im[p]-s;re[p]+=r;im[p]+=s;const w=wr*cr-wi*ci;wi=wr*ci+wi*cr;wr=w;}}}
    if(inverse)for(let i=0;i<n;i++){re[i]/=n;im[i]/=n;}
  }
  class SpectralNoiseFilter {
    constructor(){this.window=Float64Array.from({length:N},(_,i)=>Math.sin(Math.PI*(i+.5)/N));this.profile=new Float64Array(N);this.frames=0;this.previous=new Float64Array(H);this.tail=new Float64Array(H);this.re=new Float64Array(N);this.im=new Float64Array(N);}
    process(block,learn,strength=.6){
      const r=this.re,m=this.im; m.fill(0);
      for(let i=0;i<H;i++){r[i]=this.previous[i]*this.window[i];r[i+H]=block[i]*this.window[i+H];}
      this.previous.set(block); fft(r,m);
      if(learn){this.frames++;for(let i=0;i<N;i++){const power=r[i]*r[i]+m[i]*m[i];this.profile[i]+=(power-this.profile[i])/this.frames;}}
      else if(this.frames && strength>0){
        // Subtract estimated noise power, not frequencies wholesale. Preserve
        // a residual floor to avoid musical artifacts in low-SNR bins.
        const floor=1-.85*Math.min(1,strength),alpha=1+Math.min(1,strength)*.5;
        for(let i=0;i<N;i++){const p=r[i]*r[i]+m[i]*m[i],gain=Math.sqrt(Math.max(floor*floor,1-alpha*this.profile[i]/Math.max(p,1e-12)));r[i]*=gain;m[i]*=gain;}
      }
      fft(r,m,true);
      const out=new Float32Array(H);
      for(let i=0;i<H;i++){out[i]=this.tail[i]+r[i]*this.window[i];this.tail[i]=r[i+H]*this.window[i+H];}
      return out;
    }
  }
  if(typeof AudioWorkletProcessor!=='undefined'){
    class AmbientProcessor extends AudioWorkletProcessor{
      constructor(){super();this.dsp=new SpectralNoiseFilter();this.learn=true;this.strength=.6;this.block=new Float32Array(H);this.output=new Float32Array(H);this.pos=0;this.port.onmessage=e=>{if(e.data.type==='finish'){this.learn=false;this.strength=e.data.strength;} };}
      process(inputs,outputs){const input=inputs[0]?.[0],out=outputs[0]?.[0];if(!out)return true;
        for(let i=0;i<out.length;i++){out[i]=this.output[this.pos];this.block[this.pos]=input?.[i]||0;if(++this.pos===H){this.pos=0;this.output=this.dsp.process(this.block,this.learn,this.strength);if(this.learn&&this.dsp.frames%20===0)this.port.postMessage({frames:this.dsp.frames});}}
        return true;
      }
    }
    registerProcessor('bfx-sampled-ambient',AmbientProcessor);
  }
  // Own one graph per countdown; only processed audio is delivered to the
  // recorder. A zero-gain sink keeps the graph warm without mic monitoring.
  class AmbientSession{
    constructor(){this.current=null;}
    async begin(stream,strength,report){
      this.cancel();const s={ctx:null,frames:0,ready:false,strength,report};this.current=s;
      try{
        if(!stream?.getAudioTracks().length)throw Error('No microphone');
        const AC=root.AudioContext||root.webkitAudioContext;let ctx;try{ctx=new AC({sinkId:{type:'none'}});}catch(_){ctx=new AC();}s.ctx=ctx;
        await ctx.resume(); await ctx.audioWorklet.addModule(new URL('ambient-noise.js',document.baseURI));
        if(this.current!==s){await ctx.close();return;}
        const node=s.node=new AudioWorkletNode(ctx,'bfx-sampled-ambient',{numberOfInputs:1,numberOfOutputs:1,outputChannelCount:[1],channelCount:1});
        s.source=ctx.createMediaStreamSource(stream);s.dest=ctx.createMediaStreamDestination();
        const mute=ctx.createGain();mute.gain.value=0;
        s.source.connect(node);node.connect(s.dest);node.connect(mute);mute.connect(ctx.destination);
        node.port.onmessage=e=>{if(this.current===s&&e.data.frames){s.frames=e.data.frames;s.ready=s.frames>=100;report('Sampling room noise. Stay silent.');}};
      }catch(e){if(this.current===s){this.cancel();report('Noise profile unavailable. Recording will use the original microphone.');}}
    }
    finish(){const s=this.current;if(!s?.ready||s.ctx.state!=='running'){this.cancel();if(s)s.report('Room profile not ready. Recording uses the original microphone.');return null;}
      s.node.port.postMessage({type:'finish',strength:s.strength});s.report('Room noise profile applied.');return s.dest.stream.getAudioTracks()[0]||null;
    }
    cancel(){const s=this.current;this.current=null;if(!s)return;try{s.dest?.stream.getTracks().forEach(t=>t.stop());s.source?.disconnect();s.node?.disconnect();s.ctx?.close().catch(()=>{});}catch(_){} }
  }
  if(typeof module==='object'&&module.exports)module.exports={fft,SpectralNoiseFilter,N,H};
  else if(typeof document!=='undefined')root.BfxAmbient={AmbientSession};
})(globalThis);
