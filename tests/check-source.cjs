const ts = require('typescript');
const fs = require('node:fs');
const path = require('node:path');
const base = path.join(__dirname,'..','src');
let total=0, errors=0;
function walk(dir) {
  for (const entry of fs.readdirSync(dir,{withFileTypes:true})) {
    const file=path.join(dir,entry.name);
    if(entry.isDirectory()) walk(file);
    else if(/\.tsx?$/.test(file)) {
      total++;
      const result=ts.transpileModule(fs.readFileSync(file,'utf8'),{fileName:file,reportDiagnostics:true,compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext,jsx:ts.JsxEmit.Preserve,isolatedModules:true}});
      for(const diagnostic of result.diagnostics.filter(d=>d.category===ts.DiagnosticCategory.Error)) { errors++; console.error(file,ts.flattenDiagnosticMessageText(diagnostic.messageText,'\n')); }
    }
  }
}
walk(base); console.log(`${total} TypeScript files: ${errors} syntax/transpile errors (not full typechecking).`); if(errors)process.exit(1);
