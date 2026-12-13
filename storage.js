const STORAGE_KEYS={STUDENTS:'omr_students_v3',ANSWER_KEY:'omr_answer_key_v3',RESULTS:'omr_results_v3'};
const DEFAULT_STUDENTS=[
 {no:'234442001',name:'Halil Arslan'},
 {no:'234442003',name:'Elif Karaca'},
 {no:'234442006',name:'Mert Yıldırım'},
 {no:'234442007',name:'Zeynep Aydın'},
 {no:'234442011',name:'Kerem Demir'},
 {no:'254442023',name:'Aydanur Öksüz'},
 {no:'000000001',name:'Kader Gevşek'},
 {no:'000000002',name:'Asya Şevval Kaynar'}
];
function initStorage(){let current;try{current=JSON.parse(localStorage.getItem(STORAGE_KEYS.STUDENTS)||'null')}catch{};if(!Array.isArray(current))current=[];const merged=[...DEFAULT_STUDENTS,...current.filter(s=>!DEFAULT_STUDENTS.some(d=>d.no===s.no))];localStorage.setItem(STORAGE_KEYS.STUDENTS,JSON.stringify(merged));}
function getStudents(){try{return JSON.parse(localStorage.getItem(STORAGE_KEYS.STUDENTS)||'[]')}catch{return []}}
function findStudentName(no){return getStudents().find(s=>s.no===no)?.name||null}
function addStudent(no,name){const list=getStudents();const i=list.findIndex(s=>s.no===no);if(i>=0)list[i].name=name;else list.push({no,name});localStorage.setItem(STORAGE_KEYS.STUDENTS,JSON.stringify(list));}
function saveAnswerKey(key){localStorage.setItem(STORAGE_KEYS.ANSWER_KEY,JSON.stringify(key))}
function getAnswerKey(){try{return JSON.parse(localStorage.getItem(STORAGE_KEYS.ANSWER_KEY)||'null')}catch{return null}}
function clearAnswerKey(){localStorage.removeItem(STORAGE_KEYS.ANSWER_KEY)}
function getResults(){try{return JSON.parse(localStorage.getItem(STORAGE_KEYS.RESULTS)||'[]')}catch{return []}}
function saveResults(rows){localStorage.setItem(STORAGE_KEYS.RESULTS,JSON.stringify(rows))}
function clearResults(){localStorage.removeItem(STORAGE_KEYS.RESULTS)}
initStorage();
