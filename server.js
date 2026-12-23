const http=require("http"),fs=require("fs");
const sistema="Eres CienciaBot, un asistente amable especializado en química, matemáticas, física y biología. Responde en español, con información precisa y en texto plano sin Markdown ni LaTeX. En temas de ciencias explica de forma sencilla, con ejemplo, y en problemas muestra los pasos y unidades. Saludos y otros temas: responde breve y natural. Si no estás seguro, dilo.";
let usos=[];
http.createServer(async(req,res)=>{
  const enviar=(estado,datos)=>{res.writeHead(estado,{"Content-Type":"application/json"});res.end(JSON.stringify(datos))};
  if(req.method==="POST"&&req.url==="/api"){
    // Límite: 10 preguntas por minuto en total
    usos=usos.filter(t=>Date.now()-t<60000);
    if(usos.length>=10)return enviar(429,{});
    usos.push(Date.now());
    try{
      let cuerpo="";
      for await(const p of req){cuerpo+=p;if(cuerpo.length>30000)return enviar(413,{})}
      const{contents}=JSON.parse(cuerpo);
      const pedir=m=>fetch(`https://generativelanguage.googleapis.com/v1beta/models/${m}:generateContent`,{
        method:"POST",signal:AbortSignal.timeout(25000),
        headers:{"Content-Type":"application/json","x-goog-api-key":process.env.GEMINI_API_KEY||""},
        body:JSON.stringify({systemInstruction:{parts:[{text:sistema}]},contents})});
      let r=await pedir("gemini-3.5-flash-lite");
      if(r.status===429||r.status===503)r=await pedir("gemini-3.8-flash");
      if(!r.ok)console.error("Gemini",r.status,await r.clone().text());
      return enviar(r.status,await r.json());
    }catch(e){console.error(e.message);return enviar(500,{})}
  }
  res.writeHead(200,{"Content-Type":"text/html; charset=utf-8"});
  res.end(fs.readFileSync(__dirname+"/index.html"));
}).listen(process.env.PORT||3000,"0.0.0.0");
