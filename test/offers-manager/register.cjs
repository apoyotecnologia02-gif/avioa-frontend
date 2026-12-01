// Test-only TypeScript loader; production is compiled by Next.js and independently typechecked.
const ts=require('typescript'),fs=require('node:fs'),path=require('node:path'),Module=require('node:module');
const root=path.resolve(__dirname,'../..'),resolve=Module._resolveFilename;
Module._resolveFilename=function(name,parent,...rest){return resolve.call(this,name.startsWith('@/')?path.join(root,name.slice(2)):name,parent,...rest);};
for(const extension of ['.ts','.tsx'])require.extensions[extension]=(module,file)=>{const source=fs.readFileSync(file,'utf8');const out=ts.transpileModule(source,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true}});module._compile(out.outputText,file);};
