/*
 * Name = Typography 2
 * Creator = Sinjuganteng
 * Bot = NAHIDA AI
 * Note = jgn hps wm. 
*/

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import net from 'node:net';
import dns from 'node:dns';
import http from 'node:http';
import https from 'node:https';
import { spawn, spawnSync } from 'node:child_process';
import { downloadContentFromMessage } from '@whiskeysockets/baileys';
import canvasPkg from '@napi-rs/canvas';

const { createCanvas, GlobalFonts, loadImage, Path2D } = canvasPkg;

const CONFIG = {
  shareUser: 'LV1WfELN7wSxcaR10kLtrZTitbm1',
  sharePackage: 'PhPckMOCPU-6c81594831076ec4',
  shareApiBase: 'https://am.zervida.my.id/api/link',
  fontBaseUrl: 'https://raw.githubusercontent.com/boswayu77-del/intinyagitu/main/gatau%20intinya%20gitu/assets',
  fontBold: 'texgyreheros-bold.otf',
  fontDisplay: 'Anton-Regular.ttf',
  audioFilename: '9df18789d6b289c941a95402f683f473.mp4',
  width: 960,
  height: 540,
  fps: 30,
  crf: 21,
  preset: 'veryfast',
  maxPhotos: 11,
  fovDeg: 50
};

const USER_POLAROID_SLOTS = [
  'am:2E9DA18C1C69D72BFCA41533FDCFB63E0DBCD05D.jpg',
  'am:45C03679F9DA59DBF85695458B2AB153C022C3FA.jpg'
];

const SCENE_BG_SLOTS = [
  { uri: 'am:05B6E15A365587D4FF33CB38E15411863C0338D1.jpg', file: '42a3e21a45bebedb1fdb490b8d98a3d9.jpg' },
  { uri: 'am:54ECF4ADF55592E7B49B55244E3CD232697038A7.jpg', file: 'f3d315d953beb8d691fcf49e20cb238f.jpg' },
  { uri: 'am:5658C78A6651EBA8EA8FB57784A47997AB676FE3.jpg', file: 'ee99b892e6d586d8303e769ea5afb461 (1).jpg' },
  { uri: 'am:63766C24F61598729EAEB62D4499438126F53623.jpg', file: '1c219c433828916d2bad502c3af6699a.jpg' }
];

const ELEMENT_ASSETS = [
  { uri: 'am:7840413F17A317AFD01A9E5FB5A6B698318F5C68.jpg', file: 'IMG-20260325-WA0081.jpg' },
  { uri: 'am:A36AC56BB1B02132F1D1EA72688B5FD5AE752345.png', file: '1000706488-removebg-preview (1).png' },
  { uri: 'am:CD4ADD1F814DBFB783ABF0C7F65F3D368641E259.png', file: '1000706487-removebg-preview.png' },
  { uri: 'am:3ED4E8DD2790D00CADEC16FF40A39038DE9DD3E2.png', file: '1000274321-removebg-preview.png' }
];

const TEXT_LAYER_IDS = ['102408954', '102408959', '102408960', '102408961'];
const GROUP3_WALL_IDS = [
  '102408982', '102408986', '102408987',
  '102408983', '102408981', '102408988',
  '102408984', '102408985', '102408989'
];
const LAYERS = new Set(['embedScene', 'shape', 'text', 'nullobj']);
const CACHE_DIR = path.join(os.tmpdir(), 'typo2_preset_cache_' + CONFIG.sharePackage.slice(0, 10));
const PRESET_XML = "<?xml version='1.0' encoding='UTF-8' ?>\n<scene title=\"Proyek Baru 272\" width=\"1280\" height=\"720\" exportWidth=\"1280\" exportHeight=\"720\" precompose=\"dynamicResolution\" bgcolor=\"#ff000000\" totalTime=\"30599\" fps=\"60\" modifiedTime=\"1798559372125\" amver=\"1028425\" ffver=\"106\" am=\"com.alightcreative.motion/5.0.273.1028425\" amplatform=\"android\" retime=\"freeze\" thumbnailTime=\"30583\" retimeAdaptFPS=\"false\">\n  <media uri=\"am:9F7D9B300EF20DFEA465403B286D8918BEE8EED6.mp4\" filename=\"9df18789d6b289c941a95402f683f473.mp4\" title=\"9df18789d6b289c941a95402f683f473.mp4\" type=\"video/mp4\" duration=\"34629000\" size=\"1858714\" fps=\"0.30\" sig=\"9F7D9B300EF20DFEA465403B286D8918BEE8EED6\" orientation=\"0\" infoUpdated=\"1798559278257\" width=\"1024\" height=\"576\" />\n  <media uri=\"am:05B6E15A365587D4FF33CB38E15411863C0338D1.jpg\" filename=\"42a3e21a45bebedb1fdb490b8d98a3d9.jpg\" title=\"42a3e21a45bebedb1fdb490b8d98a3d9.jpg\" type=\"image/jpeg\" size=\"222932\" sig=\"05B6E15A365587D4FF33CB38E15411863C0338D1\" orientation=\"0\" infoUpdated=\"1798559278257\" width=\"675\" height=\"1200\" />\n  <media uri=\"am:7840413F17A317AFD01A9E5FB5A6B698318F5C68.jpg\" filename=\"IMG-20260325-WA0081.jpg\" title=\"IMG-20260325-WA0081.jpg\" type=\"image/png\" size=\"453429\" sig=\"7840413F17A317AFD01A9E5FB5A6B698318F5C68\" orientation=\"0\" infoUpdated=\"1798559278257\" width=\"2944\" height=\"2944\" />\n  <media uri=\"am:A36AC56BB1B02132F1D1EA72688B5FD5AE752345.png\" filename=\"1000706488-removebg-preview (1).png\" title=\"1000706488-removebg-preview (1).png\" type=\"image/png\" size=\"39780\" sig=\"A36AC56BB1B02132F1D1EA72688B5FD5AE752345\" orientation=\"0\" infoUpdated=\"1798559278257\" width=\"500\" height=\"500\" />\n  <media uri=\"am:CD4ADD1F814DBFB783ABF0C7F65F3D368641E259.png\" filename=\"1000706487-removebg-preview.png\" title=\"1000706487-removebg-preview.png\" type=\"image/png\" size=\"123025\" sig=\"CD4ADD1F814DBFB783ABF0C7F65F3D368641E259\" orientation=\"0\" infoUpdated=\"1798559278257\" width=\"500\" height=\"500\" />\n  <media uri=\"am:54ECF4ADF55592E7B49B55244E3CD232697038A7.jpg\" filename=\"f3d315d953beb8d691fcf49e20cb238f.jpg\" title=\"f3d315d953beb8d691fcf49e20cb238f.jpg\" type=\"image/jpeg\" size=\"75747\" sig=\"54ECF4ADF55592E7B49B55244E3CD232697038A7\" orientation=\"0\" infoUpdated=\"1798559278257\" width=\"735\" height=\"997\" />\n  <media uri=\"am:5658C78A6651EBA8EA8FB57784A47997AB676FE3.jpg\" filename=\"ee99b892e6d586d8303e769ea5afb461 (1).jpg\" title=\"ee99b892e6d586d8303e769ea5afb461 (1).jpg\" type=\"image/jpeg\" size=\"148919\" sig=\"5658C78A6651EBA8EA8FB57784A47997AB676FE3\" orientation=\"0\" infoUpdated=\"1798559278257\" width=\"673\" height=\"1200\" />\n  <media uri=\"am:3ED4E8DD2790D00CADEC16FF40A39038DE9DD3E2.png\" filename=\"1000274321-removebg-preview.png\" title=\"1000274321-removebg-preview.png\" type=\"image/png\" size=\"502484\" sig=\"3ED4E8DD2790D00CADEC16FF40A39038DE9DD3E2\" orientation=\"0\" infoUpdated=\"1798559278257\" width=\"630\" height=\"396\" />\n  <media uri=\"am:63766C24F61598729EAEB62D4499438126F53623.jpg\" filename=\"1c219c433828916d2bad502c3af6699a.jpg\" title=\"1c219c433828916d2bad502c3af6699a.jpg\" type=\"image/jpeg\" size=\"20833\" sig=\"63766C24F61598729EAEB62D4499438126F53623\" orientation=\"0\" infoUpdated=\"1798559278257\" width=\"410\" height=\"410\" />\n  <media uri=\"am:45C03679F9DA59DBF85695458B2AB153C022C3FA.jpg\" type=\"image/jpeg\" duration=\"0\" sig=\"45C03679F9DA59DBF85695458B2AB153C022C3FA\" orientation=\"0\" infoUpdated=\"1798559278257\" width=\"0\" height=\"0\" />\n  <media uri=\"am:2E9DA18C1C69D72BFCA41533FDCFB63E0DBCD05D.jpg\" type=\"image/jpeg\" duration=\"0\" sig=\"2E9DA18C1C69D72BFCA41533FDCFB63E0DBCD05D\" orientation=\"0\" infoUpdated=\"1798559278257\" width=\"0\" height=\"0\" />\n  <bookmark t=\"2091\" />\n  <bookmark t=\"11075\" />\n  <bookmark t=\"1175\" />\n  <bookmark t=\"5358\" />\n  <bookmark t=\"12141\" />\n  <bookmark t=\"13325\" />\n  <bookmark t=\"22608\" />\n  <bookmark t=\"7608\" />\n  <bookmark t=\"12025\" />\n  <bookmark t=\"1441\" />\n  <bookmark t=\"13891\" />\n  <bookmark t=\"23025\" />\n  <bookmark t=\"27375\" />\n  <shape id=\"102408932\" label=\"9df18789d6b289c941a95402f683f473.mp4\" hidden=\"true\" startTime=\"0\" endTime=\"30599\" fillType=\"media\" fillVideo=\"am:9F7D9B300EF20DFEA465403B286D8918BEE8EED6.mp4\" outTime=\"30599\" mediaFillMode=\"fill\" s=\".rect\">\n    <transform>\n      <location value=\"462.222260,2252.741211,0.000000\" />\n    </transform>\n    <gain value=\"0.000000\" />\n    <property name=\"size\" type=\"vec2\" value=\"640.000000,360.000000\" />\n  </shape>\n  <audio id=\"102408939\" label=\"9df18789d6b289c941a95402f683f473.mp4\" startTime=\"0\" endTime=\"30599\" src=\"am:9F7D9B300EF20DFEA465403B286D8918BEE8EED6.mp4\" outTime=\"30599\" mediaFillMode=\"fill\" />\n  <shape id=\"102408940\" label=\"42a3e21a45bebedb1fdb490b8d98a3d9.jpg\" startTime=\"1166\" endTime=\"5365\" fillType=\"media\" fillImage=\"am:05B6E15A365587D4FF33CB38E15411863C0338D1.jpg\" mediaFillMode=\"fill\" parent=\"102408952\" s=\".rect\">\n    <transform>\n      <location value=\"0.000000,0.000000,2914.000000\" />\n      <scale value=\"6.763889,6.763889\" />\n      <rotation value=\"-90.000000\" />\n    </transform>\n    <property name=\"size\" type=\"vec2\" value=\"202.500000,360.000000\" />\n  </shape>\n  <shape id=\"102408943\" label=\"IMG-20260325-WA0081.jpg\" startTime=\"1166\" endTime=\"5365\" fillType=\"media\" fillImage=\"am:7840413F17A317AFD01A9E5FB5A6B698318F5C68.jpg\" mediaFillMode=\"fill\" parent=\"102408952\" s=\".rect\">\n    <transform>\n      <location value=\"148.641602,-47.000000,1410.647461\" />\n      <scale value=\"3.613889,3.613889\" />\n      <rotation value=\"-18.658539\" />\n    </transform>\n    <effect id=\"com.alightcreative.effects.chromakey\" locallyApplied=\"false\">\n      <property name=\"keyColor\" type=\"color\" value=\"#ffffffff\" />\n      <property name=\"threshold\" type=\"float\" value=\"0.079400\" />\n      <property name=\"feather\" type=\"float\" value=\"0.050000\" />\n      <property name=\"defringe\" type=\"bool\" value=\"false\" />\n      <property name=\"invert\" type=\"bool\" value=\"false\" />\n    </effect>\n    <property name=\"size\" type=\"vec2\" value=\"360.000000,360.000000\" />\n  </shape>\n  <embedScene id=\"102408947\" label=\"Group 1\" startTime=\"1166\" endTime=\"5365\" fillType=\"intrinsic\" outTime=\"4199\" mediaFillMode=\"fill\" parent=\"102408952\">\n    <transform>\n      <location value=\"0.000000,-1.500000,2878.500000\" />\n    </transform>\n    <fillColor value=\"#ff000000\" />\n    <shadow direction=\"outside\">\n      <size value=\"14.000000\" />\n    </shadow>\n    <scene title=\"\" width=\"1280\" height=\"720\" exportWidth=\"1280\" exportHeight=\"720\" precompose=\"dynamicResolution\" bgcolor=\"#00000000\" totalTime=\"3033\" fps=\"60\" modifiedTime=\"0\" amver=\"1028425\" ffver=\"106\" am=\"com.alightcreative.motion/5.0.273.1028425\" amplatform=\"android\" retime=\"off\" retimeAdaptFPS=\"false\">\n      <shape id=\"102408944\" label=\"Persegi panjang 1\" startTime=\"0\" endTime=\"3033\" fillType=\"color\" mediaFillMode=\"fill\" s=\".rect\">\n        <transform>\n          <location value=\"640.000000,360.000000,0.000000\" />\n        </transform>\n        <property name=\"size\" type=\"vec2\" value=\"217.925964,251.703613\" />\n      </shape>\n      <shape id=\"102408945\" label=\"Persegi panjang 1 Copy\" startTime=\"0\" endTime=\"3033\" fillType=\"media\" fillImage=\"am:2E9DA18C1C69D72BFCA41533FDCFB63E0DBCD05D.jpg\" mediaFillMode=\"fill\" s=\".rect\">\n        <transform>\n          <location value=\"638.500000,303.500000,0.000000\" />\n        </transform>\n        <fillColor value=\"#ff000000\" />\n        <property name=\"size\" type=\"vec2\" value=\"196.000061,172.410828\" />\n      </shape>\n    </scene>\n  </embedScene>\n  <shape id=\"102408949\" label=\"1000706488-removebg-preview (1).png\" startTime=\"1166\" endTime=\"5365\" fillType=\"media\" fillImage=\"am:A36AC56BB1B02132F1D1EA72688B5FD5AE752345.png\" mediaFillMode=\"fill\" parent=\"102408952\" s=\".rect\">\n    <transform>\n      <location value=\"-402.500000,32.000000,2876.000000\" />\n      <scale value=\"1.190278,1.190278\" />\n      <rotation value=\"-20.853668\" />\n    </transform>\n    <shadow direction=\"outside\">\n      <size value=\"14.000000\" />\n    </shadow>\n    <property name=\"size\" type=\"vec2\" value=\"360.000000,360.000000\" />\n  </shape>\n  <shape id=\"102408950\" label=\"1000706487-removebg-preview.png\" startTime=\"1166\" endTime=\"5365\" fillType=\"media\" fillImage=\"am:CD4ADD1F814DBFB783ABF0C7F65F3D368641E259.png\" mediaFillMode=\"fill\" parent=\"102408952\" s=\".rect\">\n    <transform>\n      <location value=\"402.500000,-318.736237,2894.500000\" />\n      <rotation value=\"30.731707\" />\n    </transform>\n    <shadow direction=\"outside\">\n      <size value=\"12.000000\" />\n    </shadow>\n    <property name=\"size\" type=\"vec2\" value=\"360.000000,360.000000\" />\n  </shape>\n  <shape id=\"102408951\" label=\"Persegi panjang 1\" startTime=\"1166\" endTime=\"5365\" fillType=\"color\" mediaFillMode=\"fill\" parent=\"102408952\" s=\".rect\">\n    <transform>\n      <location value=\"0.000000,0.000000,2829.420898\" />\n      <rotation value=\"32.926830\" />\n      <opacity value=\"0.517578\" />\n    </transform>\n    <fillColor value=\"#ff000000\" />\n    <effect id=\"com.alightcreative.effects.repeat.scatter\" locallyApplied=\"false\">\n      <property name=\"count\" type=\"float\" value=\"14.000000\" />\n      <property name=\"radius\" type=\"float\" value=\"2000.000000\" />\n      <property name=\"evolution\" type=\"float\" value=\"0.410000\" />\n      <property name=\"scatterSeed\" type=\"float\" value=\"0.000000\" />\n      <property name=\"angle\" type=\"float\" value=\"0.000000\" />\n      <property name=\"scale\" type=\"float\" value=\"1.000000\" />\n      <property name=\"alpha\" type=\"float\" value=\"1.000000\" />\n      <property name=\"fillColor\" type=\"color\" value=\"#ff2d1ef6\" />\n      <property name=\"blend\" type=\"float\" value=\"0.000000\" />\n      <property name=\"colorAltCopies\" type=\"bool\" value=\"false\" />\n      <property name=\"start\" type=\"float\" value=\"0.000000\" />\n      <property name=\"end\" type=\"float\" value=\"1.000000\" />\n      <property name=\"phase\" type=\"float\" value=\"0.000000\" />\n      <property name=\"easeIn\" type=\"float\" value=\"0.000000\" />\n      <property name=\"easeOut\" type=\"float\" value=\"0.000000\" />\n      <property name=\"overlap\" type=\"float\" value=\"0.000000\" />\n      <property name=\"shape\" type=\"int\" value=\"0\" />\n      <property name=\"invert\" type=\"bool\" value=\"false\" />\n      <property name=\"randomOrder\" type=\"bool\" value=\"false\" />\n      <property name=\"seed\" type=\"float\" value=\"0.000000\" />\n    </effect>\n    <effect id=\"com.alightcreative.effects.gaussianblur\" locallyApplied=\"false\">\n      <property name=\"strength\" type=\"float\" value=\"0.170000\" />\n    </effect>\n    <property name=\"size\" type=\"vec2\" value=\"100.000000,9999.000000\" />\n  </shape>\n  <nullobj id=\"102408952\" label=\"Nol 1\" hidden=\"true\" startTime=\"1166\" endTime=\"5365\" mediaFillMode=\"fill\" parent=\"102408953\" type=\"perspective\">\n    <transform>\n      <location>\n        <kf t=\"0.998333\" v=\"0.000000,-1.000000,-1987.039063\" />\n        <kf t=\"0.002143\" v=\"0.000000,-1.000000,-1801.039063\" />\n      </location>\n    </transform>\n  </nullobj>\n  <nullobj id=\"102408953\" label=\"Nol 2\" hidden=\"true\" startTime=\"1166\" endTime=\"5365\" mediaFillMode=\"fill\" parent=\"102408955\" type=\"perspective\">\n    <transform>\n      <location>\n        <kf t=\"0.160753\" v=\"0.000000,0.000000,0.000000\" />\n        <kf t=\"0.220291\" v=\"0.000000,0.000000,-114.500000\" e=\"step 1.0 0.0\" />\n      </location>\n    </transform>\n  </nullobj>\n  <nullobj id=\"102408955\" label=\"Nol 3\" hidden=\"true\" startTime=\"1166\" endTime=\"5365\" mediaFillMode=\"fill\" type=\"perspective\">\n    <transform>\n      <location value=\"640.000000,360.000000,0.000000\" />\n    </transform>\n    <effect id=\"com.alightcreative.effects.oscillate3\" locallyApplied=\"false\">\n      <property name=\"direction\" type=\"int\" value=\"0\" />\n      <property name=\"angle\" type=\"float\" value=\"90.000000\" />\n      <property name=\"freq\" type=\"float\" value=\"0.250000\" />\n      <property name=\"mag\" type=\"float\" value=\"25.000000\" />\n      <property name=\"type\" type=\"int\" value=\"0\" />\n      <property name=\"phase\" type=\"float\" value=\"0.000000\" />\n    </effect>\n    <effect id=\"com.alightcreative.effects.oscillate3\" locallyApplied=\"false\">\n      <property name=\"direction\" type=\"int\" value=\"0\" />\n      <property name=\"angle\" type=\"float\" value=\"0.000000\" />\n      <property name=\"freq\" type=\"float\" value=\"0.250000\" />\n      <property name=\"mag\" type=\"float\" value=\"25.000000\" />\n      <property name=\"type\" type=\"int\" value=\"0\" />\n      <property name=\"phase\" type=\"float\" value=\"0.000000\" />\n    </effect>\n  </nullobj>\n  <text id=\"102408954\" startTime=\"5350\" endTime=\"7615\" fillType=\"color\" mediaFillMode=\"fill\" size=\"18.000000\" font=\"imported?name=AlteHaasGroteskBold.ttf\" wrapWidth=\"748\" align=\"center\">\n    <transform>\n      <location value=\"640.000000,360.000000,0.000000\" />\n      <opacity>\n        <kf t=\"0.298013\" v=\"1.000000\" />\n        <kf t=\"0.000000\" v=\"0.000000\" />\n        <kf t=\"0.732009\" v=\"1.000000\" />\n        <kf t=\"1.000000\" v=\"0.000000\" />\n      </opacity>\n    </transform>\n    <content>\"Get away from me\"</content>\n  </text>\n  <shape id=\"102408956\" label=\"f3d315d953beb8d691fcf49e20cb238f.jpg\" startTime=\"7600\" endTime=\"12032\" fillType=\"media\" fillImage=\"am:54ECF4ADF55592E7B49B55244E3CD232697038A7.jpg\" mediaFillMode=\"fill\" parent=\"102408957\" s=\".rect\">\n    <transform>\n      <location value=\"8.000000,552.000000,2041.000000\" />\n      <scale value=\"8.593056,8.593056\" />\n    </transform>\n    <property name=\"size\" type=\"vec2\" value=\"265.000000,360.000000\" />\n  </shape>\n  <text id=\"102408959\" startTime=\"7600\" endTime=\"12032\" fillType=\"color\" mediaFillMode=\"fill\" parent=\"102408957\" size=\"18.000000\" font=\"imported?name=FrizenLand.ttf\" wrapWidth=\"512\" align=\"left\">\n    <transform>\n      <location value=\"-59.500000,-229.500000,1898.151367\" />\n      <scale value=\"4.244141,4.244141\" />\n      <opacity>\n        <kf t=\"0.084612\" v=\"1.000000\" />\n        <kf t=\"0.001805\" v=\"0.000000\" />\n      </opacity>\n    </transform>\n    <fillColor value=\"#ffbd0000\" />\n    <content>Do i </content>\n  </text>\n  <text id=\"102408960\" label=\"Do i Copy\" startTime=\"7600\" endTime=\"12032\" fillType=\"color\" mediaFillMode=\"fill\" parent=\"102408957\" size=\"18.000000\" font=\"imported?name=FrizenLand.ttf\" wrapWidth=\"512\" align=\"left\">\n    <transform>\n      <location value=\"87.626709,-50.441956,1898.151367\" />\n      <scale value=\"4.244141,4.244141\" />\n      <opacity>\n        <kf t=\"0.084612\" v=\"1.000000\" />\n        <kf t=\"0.001805\" v=\"0.000000\" />\n      </opacity>\n    </transform>\n    <fillColor value=\"#ffbd0000\" />\n    <content>bore you</content>\n  </text>\n  <nullobj id=\"102408957\" label=\"Nol 4\" hidden=\"true\" startTime=\"7600\" endTime=\"12032\" mediaFillMode=\"fill\" parent=\"102408958\" type=\"perspective\">\n    <transform>\n      <location>\n        <kf t=\"0.001805\" v=\"0.000000,0.000000,754.500000\" />\n        <kf t=\"0.998421\" v=\"0.000000,0.000000,414.500000\" />\n      </location>\n    </transform>\n  </nullobj>\n  <nullobj id=\"102408958\" label=\"Nol 5\" hidden=\"true\" startTime=\"10866\" endTime=\"12032\" mediaFillMode=\"fill\" type=\"perspective\">\n    <transform>\n      <location>\n        <kf t=\"0.000000\" v=\"640.000000,360.000000,0.000000\" />\n        <kf t=\"0.179245\" v=\"640.000000,360.000000,-369.000000\" e=\"step 1.0 0.0\" />\n      </location>\n    </transform>\n  </nullobj>\n  <text id=\"102408961\" startTime=\"12016\" endTime=\"13332\" fillType=\"color\" mediaFillMode=\"fill\" size=\"18.000000\" font=\"imported?name=AlteHaasGroteskBold.ttf\" wrapWidth=\"512\" align=\"center\">\n    <transform>\n      <location value=\"640.000000,360.000000,0.000000\" />\n      <opacity>\n        <kf t=\"0.246960\" v=\"1.000000\" />\n        <kf t=\"0.006839\" v=\"0.000000\" />\n        <kf t=\"0.753799\" v=\"1.000000\" />\n        <kf t=\"0.994681\" v=\"0.000000\" />\n      </opacity>\n    </transform>\n    <content>\"Do you want to\"</content>\n  </text>\n  <shape id=\"102408962\" label=\"ee99b892e6d586d8303e769ea5afb461 (1).jpg\" startTime=\"13316\" endTime=\"22615\" fillType=\"media\" fillImage=\"am:5658C78A6651EBA8EA8FB57784A47997AB676FE3.jpg\" mediaFillMode=\"fill\" parent=\"102408974\" s=\".rect\">\n    <transform>\n      <location value=\"150.213989,-14.580593,1741.892456\" />\n      <scale value=\"6.361111,6.361111\" />\n      <rotation value=\"-116.341461\" />\n    </transform>\n    <property name=\"size\" type=\"vec2\" value=\"201.500000,360.000000\" />\n  </shape>\n  <embedScene id=\"102408965\" label=\"Group 2\" startTime=\"13316\" endTime=\"22615\" fillType=\"intrinsic\" outTime=\"9299\" mediaFillMode=\"fill\" parent=\"102408974\">\n    <transform>\n      <location value=\"277.596130,-72.274261,1737.611328\" />\n      <pivot value=\"0.000000,31.000000\" />\n      <rotation value=\"-43.902435\" />\n    </transform>\n    <fillColor value=\"#ff000000\" />\n    <effect id=\"com.alightcreative.effects.pagecurl\" locallyApplied=\"false\">\n      <property name=\"progress\" type=\"float\">\n        <kf t=\"0.996559\" v=\"0.180000\" e=\"cyclic 0.38303497 0.0 0.5 0.0 0.0\" />\n        <kf t=\"0.000968\" v=\"0.240000\" />\n      </property>\n      <property name=\"radius\" type=\"float\" value=\"0.157000\" />\n      <property name=\"angle\" type=\"float\" value=\"36.500000\" />\n      <property name=\"alpha\" type=\"float\" value=\"0.180000\" />\n      <property name=\"strength\" type=\"float\" value=\"0.200000\" />\n      <property name=\"backColor\" type=\"color\" value=\"#ff3b516a\" />\n      <property name=\"backAlpha\" type=\"float\" value=\"0.840000\" />\n      <property name=\"backBlendMode\" type=\"int\" value=\"1\" />\n      <property name=\"shineColor\" type=\"color\" value=\"#ff3a4d62\" />\n      <property name=\"shineAlpha\" type=\"float\" value=\"1.000000\" />\n      <property name=\"shineSpec\" type=\"float\" value=\"29.500000\" />\n      <property name=\"shineBlendMode\" type=\"int\" value=\"2\" />\n      <property name=\"dropShadowColor\" type=\"color\" value=\"#ff000000\" />\n      <property name=\"dropShadowAlpha\" type=\"float\" value=\"0.800000\" />\n      <property name=\"softDropShadow\" type=\"bool\" value=\"true\" />\n      <property name=\"frontShadowColor\" type=\"color\" value=\"#ffffffff\" />\n      <property name=\"frontShadowAlpha\" type=\"float\" value=\"1.000000\" />\n      <property name=\"frontShadowBlendMode\" type=\"int\" value=\"2\" />\n    </effect>\n    <shadow direction=\"outside\">\n      <size value=\"27.000000\" />\n    </shadow>\n    <scene title=\"\" width=\"1280\" height=\"720\" exportWidth=\"1280\" exportHeight=\"720\" precompose=\"dynamicResolution\" bgcolor=\"#00000000\" totalTime=\"9299\" fps=\"60\" modifiedTime=\"0\" amver=\"1028425\" ffver=\"106\" am=\"com.alightcreative.motion/5.0.273.1028425\" amplatform=\"android\" retime=\"off\" retimeAdaptFPS=\"false\">\n      <shape id=\"102408963\" label=\"Persegi panjang 2\" startTime=\"0\" endTime=\"9299\" fillType=\"color\" mediaFillMode=\"fill\" s=\".rect\">\n        <transform>\n          <location value=\"640.000000,391.000000,0.000000\" />\n        </transform>\n        <property name=\"size\" type=\"vec2\" value=\"188.888855,246.963074\" />\n      </shape>\n      <shape id=\"102408964\" label=\"Persegi panjang 2 Copy\" startTime=\"0\" endTime=\"9299\" fillType=\"media\" fillImage=\"am:45C03679F9DA59DBF85695458B2AB153C022C3FA.jpg\" mediaFillMode=\"fill\" s=\".rect\">\n        <transform>\n          <location value=\"640.000000,336.500000,0.000000\" />\n        </transform>\n        <fillColor value=\"#ff000000\" />\n        <property name=\"size\" type=\"vec2\" value=\"162.814819,168.740845\" />\n      </shape>\n    </scene>\n  </embedScene>\n  <embedScene id=\"102408967\" label=\"Group 2 Copy\" startTime=\"13316\" endTime=\"22615\" fillType=\"intrinsic\" outTime=\"9299\" mediaFillMode=\"fill\" parent=\"102408974\">\n    <transform>\n      <location value=\"163.969299,-17.799461,1737.611328\" />\n      <pivot value=\"0.000000,31.000000\" />\n      <rotation value=\"-26.341463\" />\n    </transform>\n    <fillColor value=\"#ff000000\" />\n    <effect id=\"com.alightcreative.effects.pagecurl\" locallyApplied=\"false\">\n      <property name=\"progress\" type=\"float\">\n        <kf t=\"0.996559\" v=\"0.180000\" e=\"cyclic 0.38303497 0.0 0.5 0.0 0.0\" />\n        <kf t=\"0.000968\" v=\"0.270000\" />\n      </property>\n      <property name=\"radius\" type=\"float\" value=\"0.157000\" />\n      <property name=\"angle\" type=\"float\" value=\"36.500000\" />\n      <property name=\"alpha\" type=\"float\" value=\"0.180000\" />\n      <property name=\"strength\" type=\"float\" value=\"0.200000\" />\n      <property name=\"backColor\" type=\"color\" value=\"#ff3b516a\" />\n      <property name=\"backAlpha\" type=\"float\" value=\"0.840000\" />\n      <property name=\"backBlendMode\" type=\"int\" value=\"1\" />\n      <property name=\"shineColor\" type=\"color\" value=\"#ff3a4d62\" />\n      <property name=\"shineAlpha\" type=\"float\" value=\"1.000000\" />\n      <property name=\"shineSpec\" type=\"float\" value=\"29.500000\" />\n      <property name=\"shineBlendMode\" type=\"int\" value=\"2\" />\n      <property name=\"dropShadowColor\" type=\"color\" value=\"#ff000000\" />\n      <property name=\"dropShadowAlpha\" type=\"float\" value=\"0.800000\" />\n      <property name=\"softDropShadow\" type=\"bool\" value=\"true\" />\n      <property name=\"frontShadowColor\" type=\"color\" value=\"#ffffffff\" />\n      <property name=\"frontShadowAlpha\" type=\"float\" value=\"1.000000\" />\n      <property name=\"frontShadowBlendMode\" type=\"int\" value=\"2\" />\n    </effect>\n    <shadow direction=\"outside\">\n      <size value=\"29.000000\" />\n    </shadow>\n    <scene title=\"\" width=\"1280\" height=\"720\" exportWidth=\"1280\" exportHeight=\"720\" precompose=\"dynamicResolution\" bgcolor=\"#00000000\" totalTime=\"9299\" fps=\"60\" modifiedTime=\"0\" amver=\"1028425\" ffver=\"106\" am=\"com.alightcreative.motion/5.0.273.1028425\" amplatform=\"android\" retime=\"off\" retimeAdaptFPS=\"false\">\n      <shape id=\"102408963\" label=\"Persegi panjang 2\" startTime=\"0\" endTime=\"9299\" fillType=\"color\" mediaFillMode=\"fill\" s=\".rect\">\n        <transform>\n          <location value=\"640.000000,391.000000,0.000000\" />\n        </transform>\n        <property name=\"size\" type=\"vec2\" value=\"188.888855,246.963074\" />\n      </shape>\n      <shape id=\"102408964\" label=\"Persegi panjang 2 Copy\" startTime=\"0\" endTime=\"9299\" fillType=\"media\" fillImage=\"am:45C03679F9DA59DBF85695458B2AB153C022C3FA.jpg\" mediaFillMode=\"fill\" s=\".rect\">\n        <transform>\n          <location value=\"640.000000,336.500000,0.000000\" />\n        </transform>\n        <fillColor value=\"#ff000000\" />\n        <property name=\"size\" type=\"vec2\" value=\"162.814819,168.740845\" />\n      </shape>\n    </scene>\n  </embedScene>\n  <shape id=\"102408968\" label=\"1000274321-removebg-preview.png\" startTime=\"13316\" endTime=\"22615\" fillType=\"media\" fillImage=\"am:3ED4E8DD2790D00CADEC16FF40A39038DE9DD3E2.png\" mediaFillMode=\"fill\" parent=\"102408974\" s=\".rect\">\n    <transform>\n      <location value=\"-170.080215,684.085938,1693.892578\" />\n      <scale value=\"1.611354,1.611354\" />\n      <rotation>\n        <kf t=\"0.000968\" v=\"-156.951202\" />\n        <kf t=\"0.999247\" v=\"-147.073151\" e=\"cyclic 0.4368139 0.0 0.5 0.0 0.0\" />\n      </rotation>\n      <opacity value=\"0.654297\" />\n    </transform>\n    <effect id=\"com.alightcreative.solidcolor\" locallyApplied=\"false\">\n      <property name=\"color\" type=\"color\" value=\"#ff000000\" />\n      <property name=\"alpha\" type=\"float\" value=\"1.000000\" />\n      <property name=\"blendMode\" type=\"int\" value=\"0\" />\n    </effect>\n    <effect id=\"com.alightcreative.effects.gaussianblur\" locallyApplied=\"false\">\n      <property name=\"strength\" type=\"float\" value=\"0.100000\" />\n    </effect>\n    <effect id=\"com.alightcreative.effects.wavewarp2\" locallyApplied=\"false\">\n      <property name=\"phase\" type=\"float\">\n        <kf t=\"0.000968\" v=\"2.530000\" />\n        <kf t=\"0.999247\" v=\"5.490000\" />\n      </property>\n      <property name=\"a1d\" type=\"float\" value=\"0.000000\" />\n      <property name=\"m1\" type=\"float\" value=\"1.200000\" />\n      <property name=\"m2\" type=\"float\" value=\"1.400000\" />\n      <property name=\"a2d\" type=\"float\" value=\"90.000000\" />\n      <property name=\"damping\" type=\"float\" value=\"0.000000\" />\n      <property name=\"dampingSpace\" type=\"float\" value=\"0.000000\" />\n      <property name=\"dampingOrigin\" type=\"float\" value=\"0.500000\" />\n      <property name=\"screenSpace\" type=\"bool\" value=\"false\" />\n    </effect>\n    <property name=\"size\" type=\"vec2\" value=\"572.500000,360.000000\" />\n  </shape>\n  <shape id=\"102408969\" label=\"Persegi panjang 2\" startTime=\"13316\" endTime=\"22615\" fillType=\"color\" mediaFillMode=\"fill\" parent=\"102408974\" s=\".rect\">\n    <transform>\n      <location value=\"150.213989,-14.580593,1651.959961\" />\n      <rotation value=\"17.560976\" />\n      <opacity value=\"0.544922\" />\n    </transform>\n    <fillColor value=\"#ff000000\" />\n    <effect id=\"com.alightcreative.effects.repeat.scatter\" locallyApplied=\"false\">\n      <property name=\"count\" type=\"float\" value=\"8.000000\" />\n      <property name=\"radius\" type=\"float\" value=\"1277.000000\" />\n      <property name=\"evolution\" type=\"float\" value=\"1.660000\" />\n      <property name=\"scatterSeed\" type=\"float\" value=\"0.000000\" />\n      <property name=\"angle\" type=\"float\" value=\"0.000000\" />\n      <property name=\"scale\" type=\"float\" value=\"1.000000\" />\n      <property name=\"alpha\" type=\"float\" value=\"1.000000\" />\n      <property name=\"fillColor\" type=\"color\" value=\"#ff2d1ef6\" />\n      <property name=\"blend\" type=\"float\" value=\"0.000000\" />\n      <property name=\"colorAltCopies\" type=\"bool\" value=\"false\" />\n      <property name=\"start\" type=\"float\" value=\"0.000000\" />\n      <property name=\"end\" type=\"float\" value=\"1.000000\" />\n      <property name=\"phase\" type=\"float\" value=\"0.000000\" />\n      <property name=\"easeIn\" type=\"float\" value=\"0.000000\" />\n      <property name=\"easeOut\" type=\"float\" value=\"0.000000\" />\n      <property name=\"overlap\" type=\"float\" value=\"0.000000\" />\n      <property name=\"shape\" type=\"int\" value=\"0\" />\n      <property name=\"invert\" type=\"bool\" value=\"false\" />\n      <property name=\"randomOrder\" type=\"bool\" value=\"false\" />\n      <property name=\"seed\" type=\"float\" value=\"0.000000\" />\n    </effect>\n    <effect id=\"com.alightcreative.effects.gaussianblur\" locallyApplied=\"false\">\n      <property name=\"strength\" type=\"float\" value=\"0.140000\" />\n    </effect>\n    <property name=\"size\" type=\"vec2\" value=\"100.000000,9999.000000\" />\n  </shape>\n  <shape id=\"102408970\" label=\"Persegi panjang 3\" startTime=\"13316\" endTime=\"22615\" fillType=\"gradient\" blending=\"overlay\" mediaFillMode=\"fill\" parent=\"102408974\" s=\".rect\">\n    <transform>\n      <location value=\"150.213989,-14.580593,720.392578\" />\n      <scale value=\"6.400000,6.400000\" />\n      <rotation value=\"-26.341463\" />\n      <opacity value=\"0.687500\" />\n    </transform>\n    <fillColor value=\"#ff9d7a43\" />\n    <gradient type=\"linear\" startColor=\"#fff4b446\" endColor=\"#ff000000\" start=\"0.000000,0.000000\" end=\"1.159902,1.531695\" />\n    <property name=\"size\" type=\"vec2\" value=\"100.000000,100.000000\" />\n  </shape>\n  <shape id=\"102408971\" label=\"Persegi panjang 3 Copy\" startTime=\"13316\" endTime=\"22615\" fillType=\"gradient\" blending=\"soft-overlay\" mediaFillMode=\"fill\" parent=\"102408974\" s=\".rect\">\n    <transform>\n      <location value=\"150.213989,-14.580593,720.392578\" />\n      <scale value=\"6.400000,6.400000\" />\n      <rotation value=\"-26.341463\" />\n    </transform>\n    <fillColor value=\"#ff9d7a43\" />\n    <gradient type=\"linear\" startColor=\"#fff4b446\" endColor=\"#ff000000\" start=\"0.000000,0.000000\" end=\"1.159902,1.531695\" />\n    <property name=\"size\" type=\"vec2\" value=\"100.000000,100.000000\" />\n  </shape>\n  <nullobj id=\"102408974\" label=\"Nol 1\" hidden=\"true\" startTime=\"13216\" endTime=\"22506\" mediaFillMode=\"fill\" parent=\"102409043\" type=\"perspective\">\n    <transform>\n      <location>\n        <kf t=\"0.071690\" v=\"-101.388611,-119.560944,-1287.392578\" e=\"cubicBezier 0.42 0.0 0.58 1.0\" />\n        <kf t=\"0.000000\" v=\"-85.122131,-362.472168,-1287.392578\" />\n      </location>\n      <rotation>\n        <kf t=\"0.071690\" v=\"26.217358\" e=\"cubicBezier 0.42 0.0 0.58 1.0\" />\n      </rotation>\n    </transform>\n    <effect id=\"com.alightcreative.effects.oscillate3\" locallyApplied=\"false\">\n      <property name=\"direction\" type=\"int\" value=\"0\" />\n      <property name=\"angle\" type=\"float\" value=\"90.000000\" />\n      <property name=\"freq\" type=\"float\" value=\"0.250000\" />\n      <property name=\"mag\" type=\"float\" value=\"25.000000\" />\n      <property name=\"type\" type=\"int\" value=\"0\" />\n      <property name=\"phase\" type=\"float\" value=\"0.000000\" />\n    </effect>\n    <effect id=\"com.alightcreative.effects.oscillate3\" locallyApplied=\"false\">\n      <property name=\"direction\" type=\"int\" value=\"0\" />\n      <property name=\"angle\" type=\"float\" value=\"0.000000\" />\n      <property name=\"freq\" type=\"float\" value=\"0.250000\" />\n      <property name=\"mag\" type=\"float\" value=\"25.000000\" />\n      <property name=\"type\" type=\"int\" value=\"0\" />\n      <property name=\"phase\" type=\"float\" value=\"0.000000\" />\n    </effect>\n  </nullobj>\n  <nullobj id=\"102409043\" label=\"Nol 10\" hidden=\"true\" startTime=\"13316\" endTime=\"22615\" mediaFillMode=\"fill\" parent=\"102408976\" type=\"perspective\">\n    <transform>\n      <rotation>\n        <kf t=\"0.069040\" v=\"0.000000\" e=\"cubicBezier 0.42 0.0 0.58 1.0\" />\n        <kf t=\"0.000968\" v=\"-35.121948\" />\n      </rotation>\n    </transform>\n  </nullobj>\n  <nullobj id=\"102408976\" label=\"Nol 6\" hidden=\"true\" startTime=\"13200\" endTime=\"22615\" mediaFillMode=\"fill\" type=\"perspective\">\n    <transform>\n      <location value=\"640.000000,360.000000,0.000000\" />\n    </transform>\n    <effect id=\"com.alightcreative.effects.oscillate3\" locallyApplied=\"false\">\n      <property name=\"direction\" type=\"int\" value=\"0\" />\n      <property name=\"angle\" type=\"float\" value=\"90.000000\" />\n      <property name=\"freq\" type=\"float\" value=\"0.250000\" />\n      <property name=\"mag\" type=\"float\" value=\"25.000000\" />\n      <property name=\"type\" type=\"int\" value=\"0\" />\n      <property name=\"phase\" type=\"float\" value=\"0.000000\" />\n    </effect>\n    <effect id=\"com.alightcreative.effects.oscillate3\" locallyApplied=\"false\">\n      <property name=\"direction\" type=\"int\" value=\"0\" />\n      <property name=\"angle\" type=\"float\" value=\"0.000000\" />\n      <property name=\"freq\" type=\"float\" value=\"0.250000\" />\n      <property name=\"mag\" type=\"float\" value=\"25.000000\" />\n      <property name=\"type\" type=\"int\" value=\"0\" />\n      <property name=\"phase\" type=\"float\" value=\"0.000000\" />\n    </effect>\n  </nullobj>\n  <shape id=\"102408977\" label=\"1c219c433828916d2bad502c3af6699a.jpg\" startTime=\"23050\" endTime=\"30599\" fillType=\"media\" fillImage=\"am:63766C24F61598729EAEB62D4499438126F53623.jpg\" mediaFillMode=\"fill\" parent=\"102408991\" s=\".rect\">\n    <transform>\n      <location value=\"0.000000,0.000000,2223.500000\" />\n      <scale value=\"5.298611,5.298611\" />\n    </transform>\n    <effect id=\"com.alightcreative.effects.exposure\" locallyApplied=\"false\">\n      <property name=\"exposure\" type=\"float\" value=\"-0.240000\" />\n      <property name=\"gamma\" type=\"float\" value=\"0.965000\" />\n      <property name=\"offset\" type=\"float\" value=\"0.000000\" />\n    </effect>\n    <property name=\"size\" type=\"vec2\" value=\"360.000000,360.000000\" />\n  </shape>\n  <embedScene id=\"102408981\" label=\"Group 3\" startTime=\"23041\" endTime=\"30599\" fillType=\"intrinsic\" outTime=\"-2147478107\" mediaFillMode=\"fill\" parent=\"102408991\">\n    <transform>\n      <location value=\"0.000000,-56.500000,2207.500000\" />\n    </transform>\n    <fillColor value=\"#ff000000\" />\n    <shadow direction=\"outside\">\n      <size value=\"11.000000\" />\n    </shadow>\n    <scene title=\"\" width=\"1280\" height=\"720\" exportWidth=\"1280\" exportHeight=\"720\" precompose=\"dynamicResolution\" bgcolor=\"#00000000\" totalTime=\"2016\" fps=\"60\" modifiedTime=\"0\" amver=\"1028425\" ffver=\"106\" am=\"com.alightcreative.motion/5.0.273.1028425\" amplatform=\"android\" retime=\"off\" retimeAdaptFPS=\"false\">\n      <shape id=\"102408978\" label=\"Persegi panjang 4\" startTime=\"0\" endTime=\"2016\" fillType=\"color\" mediaFillMode=\"fill\" s=\".rect\">\n        <transform>\n          <location value=\"640.000000,360.000000,0.000000\" />\n        </transform>\n        <property name=\"size\" type=\"vec2\" value=\"390.370361,179.407471\" />\n      </shape>\n      <shape id=\"102408979\" label=\"Persegi panjang 4 Copy\" startTime=\"0\" endTime=\"2016\" fillType=\"color\" mediaFillMode=\"fill\" s=\".rect\">\n        <transform>\n          <location value=\"640.000000,326.500000,0.000000\" />\n        </transform>\n        <fillColor value=\"#ff000000\" />\n        <property name=\"size\" type=\"vec2\" value=\"363.111267,123.703735\" />\n      </shape>\n      <text id=\"102408980\" startTime=\"0\" endTime=\"2016\" fillType=\"color\" mediaFillMode=\"fill\" size=\"18.000000\" font=\"imported?name=AlteHaasGroteskBold.ttf\" wrapWidth=\"512\" align=\"center\">\n        <transform>\n          <location value=\"640.000000,326.500000,0.000000\" />\n          <scale value=\"2.392578,2.392578\" />\n        </transform>\n        <content>? </content>\n      </text>\n    </scene>\n  </embedScene>\n  <embedScene id=\"102408982\" label=\"Group 3 Copy\" startTime=\"23041\" endTime=\"30599\" fillType=\"intrinsic\" outTime=\"-2147478107\" mediaFillMode=\"fill\" parent=\"102408991\">\n    <transform>\n      <location value=\"-897.286499,-552.500000,2207.500000\" />\n    </transform>\n    <fillColor value=\"#ff000000\" />\n    <shadow direction=\"outside\">\n      <size value=\"17.000000\" />\n    </shadow>\n    <scene title=\"\" width=\"1280\" height=\"720\" exportWidth=\"1280\" exportHeight=\"720\" precompose=\"dynamicResolution\" bgcolor=\"#00000000\" totalTime=\"2016\" fps=\"60\" modifiedTime=\"0\" amver=\"1028425\" ffver=\"106\" am=\"com.alightcreative.motion/5.0.273.1028425\" amplatform=\"android\" retime=\"off\" retimeAdaptFPS=\"false\">\n      <shape id=\"102408978\" label=\"Persegi panjang 4\" startTime=\"0\" endTime=\"2016\" fillType=\"color\" mediaFillMode=\"fill\" s=\".rect\">\n        <transform>\n          <location value=\"640.000000,360.000000,0.000000\" />\n        </transform>\n        <property name=\"size\" type=\"vec2\" value=\"390.370361,179.407471\" />\n      </shape>\n      <shape id=\"102408979\" label=\"Persegi panjang 4 Copy\" startTime=\"0\" endTime=\"2016\" fillType=\"color\" mediaFillMode=\"fill\" s=\".rect\">\n        <transform>\n          <location value=\"640.000000,326.500000,0.000000\" />\n        </transform>\n        <fillColor value=\"#ff000000\" />\n        <property name=\"size\" type=\"vec2\" value=\"363.111267,123.703735\" />\n      </shape>\n      <text id=\"102408980\" startTime=\"0\" endTime=\"2016\" fillType=\"color\" mediaFillMode=\"fill\" size=\"18.000000\" font=\"imported?name=AlteHaasGroteskBold.ttf\" wrapWidth=\"512\" align=\"center\">\n        <transform>\n          <location value=\"640.000000,326.500000,0.000000\" />\n          <scale value=\"2.392578,2.392578\" />\n        </transform>\n        <content>? </content>\n      </text>\n    </scene>\n  </embedScene>\n  <embedScene id=\"102408983\" label=\"Group 3 Copy 2\" startTime=\"23041\" endTime=\"30599\" fillType=\"intrinsic\" outTime=\"-2147478107\" mediaFillMode=\"fill\" parent=\"102408991\">\n    <transform>\n      <location value=\"-927.786499,-73.915009,2207.500000\" />\n    </transform>\n    <fillColor value=\"#ff000000\" />\n    <shadow direction=\"outside\">\n      <size value=\"19.000000\" />\n    </shadow>\n    <scene title=\"\" width=\"1280\" height=\"720\" exportWidth=\"1280\" exportHeight=\"720\" precompose=\"dynamicResolution\" bgcolor=\"#00000000\" totalTime=\"2016\" fps=\"60\" modifiedTime=\"0\" amver=\"1028425\" ffver=\"106\" am=\"com.alightcreative.motion/5.0.273.1028425\" amplatform=\"android\" retime=\"off\" retimeAdaptFPS=\"false\">\n      <shape id=\"102408978\" label=\"Persegi panjang 4\" startTime=\"0\" endTime=\"2016\" fillType=\"color\" mediaFillMode=\"fill\" s=\".rect\">\n        <transform>\n          <location value=\"640.000000,360.000000,0.000000\" />\n        </transform>\n        <property name=\"size\" type=\"vec2\" value=\"390.370361,179.407471\" />\n      </shape>\n      <shape id=\"102408979\" label=\"Persegi panjang 4 Copy\" startTime=\"0\" endTime=\"2016\" fillType=\"color\" mediaFillMode=\"fill\" s=\".rect\">\n        <transform>\n          <location value=\"640.000000,326.500000,0.000000\" />\n        </transform>\n        <fillColor value=\"#ff000000\" />\n        <property name=\"size\" type=\"vec2\" value=\"363.111267,123.703735\" />\n      </shape>\n      <text id=\"102408980\" startTime=\"0\" endTime=\"2016\" fillType=\"color\" mediaFillMode=\"fill\" size=\"18.000000\" font=\"imported?name=AlteHaasGroteskBold.ttf\" wrapWidth=\"512\" align=\"center\">\n        <transform>\n          <location value=\"640.000000,326.500000,0.000000\" />\n          <scale value=\"2.392578,2.392578\" />\n        </transform>\n        <content>? </content>\n      </text>\n    </scene>\n  </embedScene>\n  <embedScene id=\"102408984\" label=\"Group 3 Copy 3\" startTime=\"23041\" endTime=\"30599\" fillType=\"intrinsic\" outTime=\"-2147478107\" mediaFillMode=\"fill\" parent=\"102408991\">\n    <transform>\n      <location value=\"-927.643555,397.584961,2217.500000\" />\n    </transform>\n    <fillColor value=\"#ff000000\" />\n    <shadow direction=\"outside\">\n      <size value=\"10.000000\" />\n    </shadow>\n    <scene title=\"\" width=\"1280\" height=\"720\" exportWidth=\"1280\" exportHeight=\"720\" precompose=\"dynamicResolution\" bgcolor=\"#00000000\" totalTime=\"2016\" fps=\"60\" modifiedTime=\"0\" amver=\"1028425\" ffver=\"106\" am=\"com.alightcreative.motion/5.0.273.1028425\" amplatform=\"android\" retime=\"off\" retimeAdaptFPS=\"false\">\n      <shape id=\"102408978\" label=\"Persegi panjang 4\" startTime=\"0\" endTime=\"2016\" fillType=\"color\" mediaFillMode=\"fill\" s=\".rect\">\n        <transform>\n          <location value=\"640.000000,360.000000,0.000000\" />\n        </transform>\n        <property name=\"size\" type=\"vec2\" value=\"390.370361,179.407471\" />\n      </shape>\n      <shape id=\"102408979\" label=\"Persegi panjang 4 Copy\" startTime=\"0\" endTime=\"2016\" fillType=\"color\" mediaFillMode=\"fill\" s=\".rect\">\n        <transform>\n          <location value=\"640.000000,326.500000,0.000000\" />\n        </transform>\n        <fillColor value=\"#ff000000\" />\n        <property name=\"size\" type=\"vec2\" value=\"363.111267,123.703735\" />\n      </shape>\n      <text id=\"102408980\" startTime=\"0\" endTime=\"2016\" fillType=\"color\" mediaFillMode=\"fill\" size=\"18.000000\" font=\"imported?name=AlteHaasGroteskBold.ttf\" wrapWidth=\"512\" align=\"center\">\n        <transform>\n          <location value=\"640.000000,326.500000,0.000000\" />\n          <scale value=\"2.392578,2.392578\" />\n        </transform>\n        <content>? </content>\n      </text>\n    </scene>\n  </embedScene>\n  <embedScene id=\"102408985\" label=\"Group 3 Copy 4\" startTime=\"23041\" endTime=\"30599\" fillType=\"intrinsic\" outTime=\"-2147478107\" mediaFillMode=\"fill\" parent=\"102408991\">\n    <transform>\n      <location value=\"8.427917,407.902039,2207.500000\" />\n    </transform>\n    <fillColor value=\"#ff000000\" />\n    <shadow direction=\"outside\">\n      <size value=\"17.000000\" />\n    </shadow>\n    <scene title=\"\" width=\"1280\" height=\"720\" exportWidth=\"1280\" exportHeight=\"720\" precompose=\"dynamicResolution\" bgcolor=\"#00000000\" totalTime=\"2016\" fps=\"60\" modifiedTime=\"0\" amver=\"1028425\" ffver=\"106\" am=\"com.alightcreative.motion/5.0.273.1028425\" amplatform=\"android\" retime=\"off\" retimeAdaptFPS=\"false\">\n      <shape id=\"102408978\" label=\"Persegi panjang 4\" startTime=\"0\" endTime=\"2016\" fillType=\"color\" mediaFillMode=\"fill\" s=\".rect\">\n        <transform>\n          <location value=\"640.000000,360.000000,0.000000\" />\n        </transform>\n        <property name=\"size\" type=\"vec2\" value=\"390.370361,179.407471\" />\n      </shape>\n      <shape id=\"102408979\" label=\"Persegi panjang 4 Copy\" startTime=\"0\" endTime=\"2016\" fillType=\"color\" mediaFillMode=\"fill\" s=\".rect\">\n        <transform>\n          <location value=\"640.000000,326.500000,0.000000\" />\n        </transform>\n        <fillColor value=\"#ff000000\" />\n        <property name=\"size\" type=\"vec2\" value=\"363.111267,123.703735\" />\n      </shape>\n      <text id=\"102408980\" startTime=\"0\" endTime=\"2016\" fillType=\"color\" mediaFillMode=\"fill\" size=\"18.000000\" font=\"imported?name=AlteHaasGroteskBold.ttf\" wrapWidth=\"512\" align=\"center\">\n        <transform>\n          <location value=\"640.000000,326.500000,0.000000\" />\n          <scale value=\"2.392578,2.392578\" />\n        </transform>\n        <content>? </content>\n      </text>\n    </scene>\n  </embedScene>\n  <embedScene id=\"102408986\" label=\"Group 3 Copy 5\" startTime=\"23041\" endTime=\"30599\" fillType=\"intrinsic\" outTime=\"-2147478107\" mediaFillMode=\"fill\" parent=\"102408991\">\n    <transform>\n      <location value=\"5.610535,-581.597961,2207.500000\" />\n    </transform>\n    <fillColor value=\"#ff000000\" />\n    <shadow direction=\"outside\">\n      <size value=\"16.000000\" />\n    </shadow>\n    <scene title=\"\" width=\"1280\" height=\"720\" exportWidth=\"1280\" exportHeight=\"720\" precompose=\"dynamicResolution\" bgcolor=\"#00000000\" totalTime=\"2016\" fps=\"60\" modifiedTime=\"0\" amver=\"1028425\" ffver=\"106\" am=\"com.alightcreative.motion/5.0.273.1028425\" amplatform=\"android\" retime=\"off\" retimeAdaptFPS=\"false\">\n      <shape id=\"102408978\" label=\"Persegi panjang 4\" startTime=\"0\" endTime=\"2016\" fillType=\"color\" mediaFillMode=\"fill\" s=\".rect\">\n        <transform>\n          <location value=\"640.000000,360.000000,0.000000\" />\n        </transform>\n        <property name=\"size\" type=\"vec2\" value=\"390.370361,179.407471\" />\n      </shape>\n      <shape id=\"102408979\" label=\"Persegi panjang 4 Copy\" startTime=\"0\" endTime=\"2016\" fillType=\"color\" mediaFillMode=\"fill\" s=\".rect\">\n        <transform>\n          <location value=\"640.000000,326.500000,0.000000\" />\n        </transform>\n        <fillColor value=\"#ff000000\" />\n        <property name=\"size\" type=\"vec2\" value=\"363.111267,123.703735\" />\n      </shape>\n      <text id=\"102408980\" startTime=\"0\" endTime=\"2016\" fillType=\"color\" mediaFillMode=\"fill\" size=\"18.000000\" font=\"imported?name=AlteHaasGroteskBold.ttf\" wrapWidth=\"512\" align=\"center\">\n        <transform>\n          <location value=\"640.000000,326.500000,0.000000\" />\n          <scale value=\"2.392578,2.392578\" />\n        </transform>\n        <content>? </content>\n      </text>\n    </scene>\n  </embedScene>\n  <embedScene id=\"102408987\" label=\"Group 3 Copy 6\" startTime=\"23041\" endTime=\"30599\" fillType=\"intrinsic\" outTime=\"-2147478107\" mediaFillMode=\"fill\" parent=\"102408991\">\n    <transform>\n      <location value=\"891.623291,-578.811707,2207.500000\" />\n    </transform>\n    <fillColor value=\"#ff000000\" />\n    <shadow direction=\"outside\">\n      <size value=\"11.000000\" />\n    </shadow>\n    <scene title=\"\" width=\"1280\" height=\"720\" exportWidth=\"1280\" exportHeight=\"720\" precompose=\"dynamicResolution\" bgcolor=\"#00000000\" totalTime=\"2016\" fps=\"60\" modifiedTime=\"0\" amver=\"1028425\" ffver=\"106\" am=\"com.alightcreative.motion/5.0.273.1028425\" amplatform=\"android\" retime=\"off\" retimeAdaptFPS=\"false\">\n      <shape id=\"102408978\" label=\"Persegi panjang 4\" startTime=\"0\" endTime=\"2016\" fillType=\"color\" mediaFillMode=\"fill\" s=\".rect\">\n        <transform>\n          <location value=\"640.000000,360.000000,0.000000\" />\n        </transform>\n        <property name=\"size\" type=\"vec2\" value=\"390.370361,179.407471\" />\n      </shape>\n      <shape id=\"102408979\" label=\"Persegi panjang 4 Copy\" startTime=\"0\" endTime=\"2016\" fillType=\"color\" mediaFillMode=\"fill\" s=\".rect\">\n        <transform>\n          <location value=\"640.000000,326.500000,0.000000\" />\n        </transform>\n        <fillColor value=\"#ff000000\" />\n        <property name=\"size\" type=\"vec2\" value=\"363.111267,123.703735\" />\n      </shape>\n      <text id=\"102408980\" startTime=\"0\" endTime=\"2016\" fillType=\"color\" mediaFillMode=\"fill\" size=\"18.000000\" font=\"imported?name=AlteHaasGroteskBold.ttf\" wrapWidth=\"512\" align=\"center\">\n        <transform>\n          <location value=\"640.000000,326.500000,0.000000\" />\n          <scale value=\"2.392578,2.392578\" />\n        </transform>\n        <content>? </content>\n      </text>\n    </scene>\n  </embedScene>\n  <embedScene id=\"102408988\" label=\"Group 3 Copy 7\" startTime=\"23041\" endTime=\"30599\" fillType=\"intrinsic\" outTime=\"-2147478107\" mediaFillMode=\"fill\" parent=\"102408991\">\n    <transform>\n      <location value=\"885.716309,-44.337036,2207.500000\" />\n    </transform>\n    <fillColor value=\"#ff000000\" />\n    <shadow direction=\"outside\">\n      <size value=\"17.000000\" />\n    </shadow>\n    <scene title=\"\" width=\"1280\" height=\"720\" exportWidth=\"1280\" exportHeight=\"720\" precompose=\"dynamicResolution\" bgcolor=\"#00000000\" totalTime=\"2016\" fps=\"60\" modifiedTime=\"0\" amver=\"1028425\" ffver=\"106\" am=\"com.alightcreative.motion/5.0.273.1028425\" amplatform=\"android\" retime=\"off\" retimeAdaptFPS=\"false\">\n      <shape id=\"102408978\" label=\"Persegi panjang 4\" startTime=\"0\" endTime=\"2016\" fillType=\"color\" mediaFillMode=\"fill\" s=\".rect\">\n        <transform>\n          <location value=\"640.000000,360.000000,0.000000\" />\n        </transform>\n        <property name=\"size\" type=\"vec2\" value=\"390.370361,179.407471\" />\n      </shape>\n      <shape id=\"102408979\" label=\"Persegi panjang 4 Copy\" startTime=\"0\" endTime=\"2016\" fillType=\"color\" mediaFillMode=\"fill\" s=\".rect\">\n        <transform>\n          <location value=\"640.000000,326.500000,0.000000\" />\n        </transform>\n        <fillColor value=\"#ff000000\" />\n        <property name=\"size\" type=\"vec2\" value=\"363.111267,123.703735\" />\n      </shape>\n      <text id=\"102408980\" startTime=\"0\" endTime=\"2016\" fillType=\"color\" mediaFillMode=\"fill\" size=\"18.000000\" font=\"imported?name=AlteHaasGroteskBold.ttf\" wrapWidth=\"512\" align=\"center\">\n        <transform>\n          <location value=\"640.000000,326.500000,0.000000\" />\n          <scale value=\"2.392578,2.392578\" />\n        </transform>\n        <content>? </content>\n      </text>\n    </scene>\n  </embedScene>\n  <embedScene id=\"102408989\" label=\"Group 3 Copy 8\" startTime=\"23041\" endTime=\"30599\" fillType=\"intrinsic\" outTime=\"-2147478107\" mediaFillMode=\"fill\" parent=\"102408991\">\n    <transform>\n      <location value=\"876.940430,402.110901,2207.500000\" />\n    </transform>\n    <fillColor value=\"#ff000000\" />\n    <shadow direction=\"outside\">\n      <size value=\"19.000000\" />\n    </shadow>\n    <scene title=\"\" width=\"1280\" height=\"720\" exportWidth=\"1280\" exportHeight=\"720\" precompose=\"dynamicResolution\" bgcolor=\"#00000000\" totalTime=\"2016\" fps=\"60\" modifiedTime=\"0\" amver=\"1028425\" ffver=\"106\" am=\"com.alightcreative.motion/5.0.273.1028425\" amplatform=\"android\" retime=\"off\" retimeAdaptFPS=\"false\">\n      <shape id=\"102408978\" label=\"Persegi panjang 4\" startTime=\"0\" endTime=\"2016\" fillType=\"color\" mediaFillMode=\"fill\" s=\".rect\">\n        <transform>\n          <location value=\"640.000000,360.000000,0.000000\" />\n        </transform>\n        <property name=\"size\" type=\"vec2\" value=\"390.370361,179.407471\" />\n      </shape>\n      <shape id=\"102408979\" label=\"Persegi panjang 4 Copy\" startTime=\"0\" endTime=\"2016\" fillType=\"color\" mediaFillMode=\"fill\" s=\".rect\">\n        <transform>\n          <location value=\"640.000000,326.500000,0.000000\" />\n        </transform>\n        <fillColor value=\"#ff000000\" />\n        <property name=\"size\" type=\"vec2\" value=\"363.111267,123.703735\" />\n      </shape>\n      <text id=\"102408980\" startTime=\"0\" endTime=\"2016\" fillType=\"color\" mediaFillMode=\"fill\" size=\"18.000000\" font=\"imported?name=AlteHaasGroteskBold.ttf\" wrapWidth=\"512\" align=\"center\">\n        <transform>\n          <location value=\"640.000000,326.500000,0.000000\" />\n          <scale value=\"2.392578,2.392578\" />\n        </transform>\n        <content>? </content>\n      </text>\n    </scene>\n  </embedScene>\n  <shape id=\"102408990\" label=\"Persegi panjang 4\" startTime=\"23033\" endTime=\"30599\" fillType=\"color\" mediaFillMode=\"fill\" parent=\"102408991\" s=\".rect\">\n    <transform>\n      <location value=\"0.000000,0.000000,2184.500000\" />\n      <rotation value=\"27.439026\" />\n      <opacity value=\"0.544922\" />\n    </transform>\n    <fillColor value=\"#ff000000\" />\n    <effect id=\"com.alightcreative.effects.repeat.scatter\" locallyApplied=\"false\">\n      <property name=\"count\" type=\"float\" value=\"10.000000\" />\n      <property name=\"radius\" type=\"float\" value=\"2000.000000\" />\n      <property name=\"evolution\" type=\"float\" value=\"1.510000\" />\n      <property name=\"scatterSeed\" type=\"float\" value=\"0.000000\" />\n      <property name=\"angle\" type=\"float\" value=\"0.000000\" />\n      <property name=\"scale\" type=\"float\" value=\"1.000000\" />\n      <property name=\"alpha\" type=\"float\" value=\"1.000000\" />\n      <property name=\"fillColor\" type=\"color\" value=\"#ff2d1ef6\" />\n      <property name=\"blend\" type=\"float\" value=\"0.000000\" />\n      <property name=\"colorAltCopies\" type=\"bool\" value=\"false\" />\n      <property name=\"start\" type=\"float\" value=\"0.000000\" />\n      <property name=\"end\" type=\"float\" value=\"1.000000\" />\n      <property name=\"phase\" type=\"float\" value=\"0.000000\" />\n      <property name=\"easeIn\" type=\"float\" value=\"0.000000\" />\n      <property name=\"easeOut\" type=\"float\" value=\"0.000000\" />\n      <property name=\"overlap\" type=\"float\" value=\"0.000000\" />\n      <property name=\"shape\" type=\"int\" value=\"0\" />\n      <property name=\"invert\" type=\"bool\" value=\"false\" />\n      <property name=\"randomOrder\" type=\"bool\" value=\"false\" />\n      <property name=\"seed\" type=\"float\" value=\"0.000000\" />\n    </effect>\n    <effect id=\"com.alightcreative.effects.gaussianblur\" locallyApplied=\"false\">\n      <property name=\"strength\" type=\"float\" value=\"0.150000\" />\n    </effect>\n    <property name=\"size\" type=\"vec2\" value=\"100.000000,9999.000000\" />\n  </shape>\n  <nullobj id=\"102408991\" label=\"Nol 7\" hidden=\"true\" startTime=\"23016\" endTime=\"30599\" mediaFillMode=\"fill\" parent=\"102408992\" type=\"perspective\">\n    <transform>\n      <location>\n        <kf t=\"0.000000\" v=\"0.000000,-1.000000,-596.531250\" />\n        <kf t=\"0.998945\" v=\"0.000000,-1.000000,-1134.031250\" />\n      </location>\n    </transform>\n  </nullobj>\n  <nullobj id=\"102408992\" label=\"Nol 8\" hidden=\"true\" startTime=\"23016\" endTime=\"30599\" mediaFillMode=\"fill\" parent=\"102408993\" type=\"perspective\">\n    <transform>\n      <location>\n        <kf t=\"0.539628\" v=\"0.000000,0.000000,0.000000\" />\n        <kf t=\"0.574839\" v=\"0.000000,0.000000,-343.500000\" e=\"step 1.0 0.0\" />\n      </location>\n    </transform>\n  </nullobj>\n  <nullobj id=\"102408993\" label=\"Nol 9\" hidden=\"true\" startTime=\"23016\" endTime=\"30599\" mediaFillMode=\"fill\" type=\"perspective\">\n    <transform>\n      <location value=\"640.000000,360.000000,0.000000\" />\n    </transform>\n    <effect id=\"com.alightcreative.effects.oscillate3\" locallyApplied=\"false\">\n      <property name=\"direction\" type=\"int\" value=\"0\" />\n      <property name=\"angle\" type=\"float\" value=\"90.000000\" />\n      <property name=\"freq\" type=\"float\" value=\"0.250000\" />\n      <property name=\"mag\" type=\"float\" value=\"25.000000\" />\n      <property name=\"type\" type=\"int\" value=\"0\" />\n      <property name=\"phase\" type=\"float\" value=\"0.000000\" />\n    </effect>\n    <effect id=\"com.alightcreative.effects.oscillate3\" locallyApplied=\"false\">\n      <property name=\"direction\" type=\"int\" value=\"0\" />\n      <property name=\"angle\" type=\"float\" value=\"0.000000\" />\n      <property name=\"freq\" type=\"float\" value=\"0.250000\" />\n      <property name=\"mag\" type=\"float\" value=\"25.000000\" />\n      <property name=\"type\" type=\"int\" value=\"0\" />\n      <property name=\"phase\" type=\"float\" value=\"0.000000\" />\n    </effect>\n  </nullobj>\n</scene>";

const BOLD_MAP = {
  A: '𝗔', B: '𝗕', C: '𝗖', D: '𝗗', E: '𝗘', F: '𝗙', G: '𝗚', H: '𝗛', I: '𝗜', J: '𝗝', K: '𝗞', L: '𝗟', M: '𝗠',
  N: '𝗡', O: '𝗢', P: '𝗣', Q: '𝗤', R: '𝗥', S: '𝗦', T: '𝗧', U: '𝗨', V: '𝗩', W: '𝗪', X: '𝗫', Y: '𝗬', Z: '𝗭',
  a: '𝗮', b: '𝗯', c: '𝗰', d: '𝗱', e: '𝗲', f: '𝗳', g: '𝗴', h: '𝗵', i: '𝗶', j: '𝗷', k: '𝗸', l: '𝗹', m: '𝗺',
  n: '𝗻', o: '𝗼', p: '𝗽', q: '𝗾', r: '𝗿', s: '𝘀', t: '𝘁', u: '𝘂', v: '𝘃', w: '𝘄', x: '𝘅', y: '𝘆', z: '𝘇',
  0: '𝟬', 1: '𝟭', 2: '𝟮', 3: '𝟯', 4: '𝟰', 5: '𝟱', 6: '𝟲', 7: '𝟳', 8: '𝟴', 9: '𝟵'
};

const SC_MAP = {
  a: 'ᴀ', b: 'ʙ', c: 'ᴄ', d: 'ᴅ', e: 'ᴇ', f: 'ꜰ', g: 'ɢ', h: 'ʜ', i: 'ɪ', j: 'ᴊ', k: 'ᴋ', l: 'ʟ', m: 'ᴍ',
  n: 'ɴ', o: 'ᴏ', p: 'ᴘ', q: 'ǫ', r: 'ʀ', s: 's', t: 'ᴛ', u: 'ᴜ', v: 'ᴠ', w: 'ᴡ', x: 'x', y: 'ʏ', z: 'ᴢ'
};

function boldTitle(text) {
  return String(text || '').replace(/[A-Za-z0-9]/g, (c) => BOLD_MAP[c] || c);
}

function sc(text) {
  return String(text || '').toLowerCase().replace(/[a-z]/g, (c) => SC_MAP[c] || c);
}

function nahidaText(message, details, title) {
  const lines = [
    boldTitle(title ? 'NAHIDA AI - ' + title.toUpperCase() : 'NAHIDA AI'),
    ''
  ];
  if (message) lines.push(sc(message));
  if (Array.isArray(details) && details.length) {
    lines.push('');
    for (let i = 0; i < details.length; i++) {
      const pair = details[i];
      if (!pair || !pair[0]) continue;
      lines.push(sc(pair[0]) + ': ' + String(pair[1] !== undefined ? pair[1] : ''));
    }
  }
  return lines.join('\n');
}

function resolveMsgKey(m) {
  if (m && m.raw && m.raw.key) return m.raw.key;
  if (m && m.key) return m.key;
  return null;
}

function resolveQuoted(m) {
  if (m && m.raw) return m.raw;
  return m;
}

async function react(sock, m, emoji) {
  const key = resolveMsgKey(m);
  if (!sock || !m || !m.chat || !key) return;
  try {
    await sock.sendMessage(m.chat, { react: { text: emoji, key: key } });
  } catch (_err) {}
}

async function reply(sock, m, text) {
  if (sock && m && m.chat) {
    return sock.sendMessage(m.chat, { text: text }, { quoted: resolveQuoted(m) });
  }
  if (m && typeof m.reply === 'function') {
    return m.reply(text);
  }
  return null;
}

function isPrivateIp(ip) {
  if (!ip) return true;
  if (net.isIPv4(ip)) {
    const p = ip.split('.').map(Number);
    if (p[0] === 10 || p[0] === 127 || p[0] === 0) return true;
    if (p[0] === 169 && p[1] === 254) return true;
    if (p[0] === 172 && p[1] >= 16 && p[1] <= 31) return true;
    if (p[0] === 192 && p[1] === 168) return true;
    if (p[0] === 100 && p[1] >= 64 && p[1] <= 127) return true;
    return false;
  }
  const low = ip.toLowerCase();
  if (low === '::1' || low === '::') return true;
  if (low.startsWith('fc') || low.startsWith('fd') || low.startsWith('fe80')) return true;
  if (low.startsWith('::ffff:')) return isPrivateIp(low.slice(7));
  return false;
}

function safeLookup(hostname, options, cb) {
  dns.lookup(hostname, options, (err, addr, family) => {
    if (err) return cb(err);
    const list = Array.isArray(addr) ? addr : [{ address: addr, family: family }];
    if (list.some((item) => isPrivateIp(item.address))) {
      return cb(new Error('Host tidak diizinkan'));
    }
    return cb(null, addr, family);
  });
}

function downloadUrl(url, accept, redirects) {
  const hop = typeof redirects === 'number' ? redirects : 0;
  return new Promise((resolve, reject) => {
    let parsed;
    try {
      parsed = new URL(url);
    } catch (_err) {
      return reject(new Error('URL tidak valid: ' + url));
    }
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return reject(new Error('Protokol URL harus http atau https'));
    }
    const mod = parsed.protocol === 'https:' ? https : http;
    const req = mod.get(
      {
        hostname: parsed.hostname,
        port: parsed.port || undefined,
        path: parsed.pathname + parsed.search,
        lookup: safeLookup,
        timeout: 30000,
        headers: {
          'User-Agent': 'Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36 Chrome/120.0.0.0 Mobile Safari/537.36',
          Accept: accept || '*/*'
        }
      },
      (res) => {
        const code = res.statusCode || 0;
        if (code >= 300 && code < 400 && res.headers.location && hop < 5) {
          res.resume();
          const next = new URL(res.headers.location, parsed).toString();
          return downloadUrl(next, accept, hop + 1).then(resolve, reject);
        }
        if (code < 200 || code >= 300) {
          res.resume();
          return reject(new Error('HTTP ' + code + ' saat mengunduh ' + parsed.hostname));
        }
        const chunks = [];
        let total = 0;
        res.on('data', (chunk) => {
          total += chunk.length;
          if (total > 35 * 1024 * 1024) {
            req.destroy();
            return reject(new Error('Ukuran file terlalu besar (>35MB)'));
          }
          chunks.push(chunk);
        });
        res.on('end', () => resolve(Buffer.concat(chunks)));
        res.on('error', reject);
      }
    );
    req.on('timeout', () => {
      req.destroy();
      reject(new Error('Timeout saat mengunduh media'));
    });
    req.on('error', reject);
  });
}

function sniffImage(b) {
  if (!b || b.length < 12) return null;
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'jpeg';
  if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return 'png';
  if (b[0] === 0x47 && b[1] === 0x49 && b[2] === 0x46) return 'gif';
  if (b.slice(0, 4).toString('ascii') === 'RIFF' && b.slice(8, 12).toString('ascii') === 'WEBP') return 'webp';
  return null;
}

async function decodeImageBuffer(buf) {
  const kind = sniffImage(buf);
  if (!kind) throw new Error('File bukan gambar valid (PNG/JPG/WEBP)');
  let img;
  try {
    img = await loadImage(buf);
  } catch (_err) {
    const conv = spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', 'pipe:0', '-f', 'image2pipe', '-vcodec', 'png', 'pipe:1'], {
      input: buf,
      maxBuffer: 25 * 1024 * 1024
    });
    if (conv.status !== 0 || !conv.stdout || !conv.stdout.length) {
      throw new Error('Gagal decode gambar ' + kind);
    }
    img = await loadImage(conv.stdout);
  }
  const maxDim = 1440;
  const ratio = Math.min(1, maxDim / Math.max(img.width || 1, img.height || 1));
  const c = createCanvas(Math.max(1, Math.round(img.width * ratio)), Math.max(1, Math.round(img.height * ratio)));
  const x = c.getContext('2d');
  x.imageSmoothingEnabled = true;
  x.imageSmoothingQuality = 'high';
  x.drawImage(img, 0, 0, c.width, c.height);
  return c;
}

async function loadPhoto(url) {
  const buf = await downloadUrl(url, 'image/*');
  return decodeImageBuffer(buf);
}

function buildShareAssetUrl(filename) {
  return (
    CONFIG.shareApiBase.replace(/\/$/, '') +
    '/' +
    encodeURIComponent(CONFIG.sharePackage) +
    '/media/' +
    encodeURIComponent(filename) +
    '?user=' +
    encodeURIComponent(CONFIG.shareUser)
  );
}

async function fetchCachedShareFile(filename, expectImage) {
  try { fs.mkdirSync(CACHE_DIR, { recursive: true }); } catch (_err) {}
  const safeName = filename.replace(/[^a-zA-Z0-9._-]/g, '_');
  const cachePath = path.join(CACHE_DIR, safeName);
  if (fs.existsSync(cachePath) && fs.statSync(cachePath).size > 64) {
    const cached = fs.readFileSync(cachePath);
    if (!expectImage || sniffImage(cached)) return cached;
    try { fs.unlinkSync(cachePath); } catch (_err) {}
  }
  const url = buildShareAssetUrl(filename);
  let lastErr = null;
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const buf = await downloadUrl(url, '*/*');
      if (expectImage && !sniffImage(buf)) {
        throw new Error('Respon bukan gambar valid untuk ' + filename);
      }
      try { fs.writeFileSync(cachePath, buf); } catch (_err) {}
      return buf;
    } catch (err) {
      lastErr = err;
      await new Promise((r) => setTimeout(r, 400 * (attempt + 1)));
    }
  }
  throw lastErr || new Error('Gagal mengunduh ' + filename);
}

let presetBundlePromise = null;
function loadPresetBundle() {
  if (!presetBundlePromise) {
    presetBundlePromise = (async () => {
      const elements = new Map();
      const backgrounds = new Map();
      let audioBuffer = null;

      for (let i = 0; i < ELEMENT_ASSETS.length; i++) {
        const item = ELEMENT_ASSETS[i];
        try {
          const buf = await fetchCachedShareFile(item.file, true);
          elements.set(item.uri, await decodeImageBuffer(buf));
        } catch (err) {
          console.warn('[typography2] gagal ambil elemen', item.file, (err && err.message) || err);
        }
      }

      for (let i = 0; i < SCENE_BG_SLOTS.length; i++) {
        const item = SCENE_BG_SLOTS[i];
        try {
          const buf = await fetchCachedShareFile(item.file, true);
          backgrounds.set(item.uri, await decodeImageBuffer(buf));
        } catch (err) {
          console.warn('[typography2] gagal ambil background', item.file, (err && err.message) || err);
        }
      }

      if (CONFIG.audioFilename) {
        try {
          audioBuffer = await fetchCachedShareFile(CONFIG.audioFilename, false);
        } catch (err) {
          console.warn('[typography2] gagal ambil audio preset:', (err && err.message) || err);
        }
      }

      const fontBase = CONFIG.fontBaseUrl.replace(/\/$/, '');
      const fontJobs = [
        { name: 'Typo2Bold', file: CONFIG.fontBold },
        { name: 'Typo2Display', file: CONFIG.fontDisplay }
      ];
      for (let i = 0; i < fontJobs.length; i++) {
        try {
          const fbuf = await downloadUrl(fontBase + '/' + fontJobs[i].file, '*/*');
          GlobalFonts.register(fbuf, fontJobs[i].name);
        } catch (_err) {}
      }

      return { elements: elements, backgrounds: backgrounds, audioBuffer: audioBuffer };
    })().catch((err) => {
      presetBundlePromise = null;
      throw err;
    });
  }
  return presetBundlePromise;
}

function unwrapMessage(msg) {
  let cur = msg;
  for (let i = 0; i < 6 && cur && typeof cur === 'object'; i++) {
    if (cur.ephemeralMessage && cur.ephemeralMessage.message) { cur = cur.ephemeralMessage.message; continue; }
    if (cur.viewOnceMessage && cur.viewOnceMessage.message) { cur = cur.viewOnceMessage.message; continue; }
    if (cur.viewOnceMessageV2 && cur.viewOnceMessageV2.message) { cur = cur.viewOnceMessageV2.message; continue; }
    if (cur.viewOnceMessageV2Extension && cur.viewOnceMessageV2Extension.message) { cur = cur.viewOnceMessageV2Extension.message; continue; }
    break;
  }
  return cur;
}

async function extractQuotedAudio(m) {
  const qmsg = unwrapMessage(m && m.quoted && m.quoted.message);
  if (!qmsg) return null;
  const media = qmsg.audioMessage || qmsg.videoMessage || qmsg.documentMessage;
  if (!media) return null;
  const mediaType = qmsg.audioMessage ? 'audio' : (qmsg.videoMessage ? 'video' : 'document');
  const stream = await downloadContentFromMessage(media, mediaType);
  const chunks = [];
  for await (const chunk of stream) chunks.push(chunk);
  return Buffer.concat(chunks);
}

function parseXml(source) {
  const root = { tag: 'root', attrs: {}, kids: [], text: '' };
  const stack = [root];
  const re = /<!--[\s\S]*?-->|<\?[\s\S]*?\?>|<\/([\w.-]+)\s*>|<([\w.-]+)((?:\s+[\w:.-]+="[^"]*")*)\s*(\/?)>|([^<]+)/g;
  const decode = (v) => v
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, '&');

  for (const m of source.matchAll(re)) {
    const close = m[1];
    const open = m[2];
    const rawAttrs = m[3];
    const selfClose = m[4];
    const text = m[5];
    const top = stack[stack.length - 1];
    if (close) {
      stack.pop();
    } else if (open) {
      const attrs = {};
      for (const a of rawAttrs.matchAll(/([\w:.-]+)="([^"]*)"/g)) {
        attrs[a[1]] = decode(a[2]);
      }
      const node = { tag: open, attrs: attrs, kids: [], text: '' };
      top.kids.push(node);
      if (!selfClose) stack.push(node);
    } else if (text && text.trim()) {
      top.text += decode(text);
    }
  }
  return root.kids.find((n) => n.tag === 'scene');
}

function child(node, tag) {
  return node && node.kids ? node.kids.find((n) => n.tag === tag) : null;
}

function nums(v) {
  return String(v).split(',').map(Number);
}

function bezier(x1, y1, x2, y2, p) {
  const at = (a, b, s) => 3 * a * s * Math.pow(1 - s, 2) + 3 * b * s * s * (1 - s) + Math.pow(s, 3);
  let lo = 0;
  let hi = 1;
  for (let i = 0; i < 18; i++) {
    const mid = (lo + hi) / 2;
    if (at(x1, x2, mid) < p) lo = mid;
    else hi = mid;
  }
  return at(y1, y2, (lo + hi) / 2);
}

function ease(spec, p) {
  if (!spec) return p;
  if (spec.startsWith('reverse ')) return 1 - ease(spec.slice(8), 1 - p);
  const parts = spec.split(/\s+/);
  const type = parts[0];
  if (type === 'cubicBezier') {
    return bezier(Number(parts[1]), Number(parts[2]), Number(parts[3]), Number(parts[4]), p);
  }
  if (type === 'step') {
    const stepAt = Number(parts[1]);
    return p >= (isNaN(stepAt) ? 1 : stepAt) ? 1 : 0;
  }
  if (type === 'cyclic') {
    const freq = Number(parts[1]) || 0.5;
    const phase = Number(parts[2]) || 0;
    const cycles = Math.max(1, freq * 8);
    return 0.5 - 0.5 * Math.cos((p * cycles + phase) * Math.PI * 2);
  }
  if (type === 'elastic') {
    return p >= 1 ? 1 : 1 - Math.exp(-6 * p) * Math.cos(10 * p);
  }
  return p;
}

function evalValue(node, p, fallback) {
  if (!node) return fallback;
  if (node.attrs && node.attrs.value !== undefined) return nums(node.attrs.value);
  const keys = (node.kids || [])
    .filter((n) => n.tag === 'kf')
    .map((n) => ({ t: Number(n.attrs.t), v: nums(n.attrs.v), e: n.attrs.e }))
    .sort((a, b) => a.t - b.t);
  if (!keys.length) return fallback;
  if (p <= keys[0].t) return keys[0].v;
  for (let i = 1; i < keys.length; i++) {
    const a = keys[i - 1];
    const b = keys[i];
    if (p <= b.t) {
      const q = ease(b.e, (p - a.t) / (b.t - a.t || 1));
      return a.v.map((v, j) => v + (b.v[j] - v) * q);
    }
  }
  return keys[keys.length - 1].v;
}

function getEffects(layer, suffix) {
  return (layer.kids || []).filter((n) => n.tag === 'effect' && n.attrs.id && n.attrs.id.endsWith(suffix));
}

function getEffect(layer, suffix) {
  return (layer.kids || []).find((n) => n.tag === 'effect' && n.attrs.id && n.attrs.id.endsWith(suffix)) || null;
}

function getProp(node, name, p, fallback) {
  if (!node || !node.kids) return fallback;
  const found = node.kids.find((n) => n.tag === 'property' && n.attrs.name === name);
  return found ? evalValue(found, p, fallback) : fallback;
}

function parseColorRgba(hex) {
  const h = hex || '#ffffffff';
  const a = parseInt(h.slice(1, 3), 16) / 255;
  const r = parseInt(h.slice(3, 5), 16);
  const g = parseInt(h.slice(5, 7), 16);
  const b = parseInt(h.slice(7, 9), 16);
  return { r: r, g: g, b: b, a: a };
}

function parseColor(hex) {
  const c = parseColorRgba(hex);
  return 'rgba(' + c.r + ',' + c.g + ',' + c.b + ',' + c.a.toFixed(3) + ')';
}

function timingOf(layer, t) {
  const start = Number(layer.attrs.startTime || 0);
  const end = Number(layer.attrs.endTime || 0);
  const p = (t - start) / (end - start || 1);
  return { on: t >= start && t < end, p: p < 0 ? 0 : p > 1 ? 1 : p, start: start };
}

function opacityOf(layer, p) {
  const tr = child(layer, 'transform');
  return evalValue(child(tr, 'opacity'), p, [1])[0];
}

function oscOffset(layer, sec, p) {
  const list = getEffects(layer, '.oscillate3');
  let dx = 0;
  let dy = 0;
  for (let i = 0; i < list.length; i++) {
    const ef = list[i];
    const angle = (getProp(ef, 'angle', p, [0])[0] * Math.PI) / 180;
    const freq = getProp(ef, 'freq', p, [0.25])[0];
    const mag = getProp(ef, 'mag', p, [0])[0];
    const phase = getProp(ef, 'phase', p, [0])[0];
    const d = Math.sin(sec * freq * Math.PI * 2 + phase * Math.PI * 2) * mag;
    dx += Math.cos(angle) * d;
    dy += Math.sin(angle) * d;
  }
  return [dx, dy];
}

function resolveWorldTransform(layer, byId, t, sceneW, sceneH) {
  const chain = [];
  let cur = layer;
  let guard = 0;
  while (cur && guard < 12) {
    chain.push(cur);
    cur = cur.attrs && cur.attrs.parent ? byId.get(cur.attrs.parent) : null;
    guard++;
  }
  chain.reverse();

  const sec = t / 1000;
  let wx = 0;
  let wy = 0;
  let wz = 0;
  let wr = 0;
  let wsx = 1;
  let wsy = 1;
  let usePerspective = false;

  for (let i = 0; i < chain.length; i++) {
    const node = chain[i];
    if (node.attrs && node.attrs.type === 'perspective') usePerspective = true;
    const tm = timingOf(node, t);
    const tr = child(node, 'transform');
    const loc = evalValue(child(tr, 'location'), tm.p, [0, 0, 0]);
    const rot = evalValue(child(tr, 'rotation'), tm.p, [0])[0];
    const scl = evalValue(child(tr, 'scale'), tm.p, [1, 1]);
    const osc = oscOffset(node, sec, tm.p);

    const lx = (loc[0] || 0) + osc[0];
    const ly = (loc[1] || 0) + osc[1];
    const lz = loc[2] || 0;

    if (i === 0) {
      wx = lx;
      wy = ly;
      wz = lz;
      wr = rot;
      wsx = scl[0];
      wsy = scl[1];
    } else {
      const rad = (wr * Math.PI) / 180;
      const cos = Math.cos(rad);
      const sin = Math.sin(rad);
      const rx = (lx * wsx) * cos - (ly * wsy) * sin;
      const ry = (lx * wsx) * sin + (ly * wsy) * cos;
      wx += rx;
      wy += ry;
      wz += lz;
      wr += rot;
      wsx *= scl[0];
      wsy *= scl[1];
    }
  }

  const leafTr = child(layer, 'transform');
  const leafTm = timingOf(layer, t);
  const piv = evalValue(child(leafTr, 'pivot'), leafTm.p, [0, 0]);

  let screenX = wx;
  let screenY = wy;
  let perspScale = 1;

  if (usePerspective || Math.abs(wz) > 1) {
    const halfFov = (CONFIG.fovDeg * Math.PI) / 360;
    const focal = sceneW / (2 * Math.tan(halfFov));
    const denom = focal + wz;
    if (denom <= 25) return null;
    perspScale = focal / denom;
    const cx = sceneW / 2;
    const cy = sceneH / 2;
    screenX = cx + (wx - cx) * perspScale;
    screenY = cy + (wy - cy) * perspScale;
  }

  return {
    x: screenX,
    y: screenY,
    r: wr,
    sx: wsx * perspScale,
    sy: wsy * perspScale,
    px: piv[0] || 0,
    py: piv[1] || 0
  };
}

function makeChromaKeyed(img, keyHex, threshold, feather) {
  const c = createCanvas(img.width, img.height);
  const ctx = c.getContext('2d');
  ctx.drawImage(img, 0, 0);
  const id = ctx.getImageData(0, 0, c.width, c.height);
  const data = id.data;
  const kc = parseColorRgba(keyHex || '#ffffffff');
  const thr = Math.max(0.11, threshold || 0.08);
  const fea = Math.max(0.05, feather || 0.05);
  const maxDist = 441.67295593;
  for (let i = 0; i < data.length; i += 4) {
    const dr = data[i] - kc.r;
    const dg = data[i + 1] - kc.g;
    const db = data[i + 2] - kc.b;
    const d = Math.sqrt(dr * dr + dg * dg + db * db) / maxDist;
    if (d <= thr) {
      data[i + 3] = 0;
    } else if (d < thr + fea) {
      const k = (d - thr) / fea;
      data[i + 3] = Math.round(data[i + 3] * k);
    }
  }
  ctx.putImageData(id, 0, 0);
  return c;
}

function makeSolidTinted(img, fillHex) {
  const c = createCanvas(img.width, img.height);
  const ctx = c.getContext('2d');
  ctx.drawImage(img, 0, 0);
  ctx.globalCompositeOperation = 'source-in';
  ctx.fillStyle = parseColor(fillHex || '#ff000000');
  ctx.fillRect(0, 0, c.width, c.height);
  return c;
}

function makeExposureAdjusted(img, ev, gamma, offset) {
  const c = createCanvas(img.width, img.height);
  const ctx = c.getContext('2d');
  ctx.drawImage(img, 0, 0);
  const id = ctx.getImageData(0, 0, c.width, c.height);
  const data = id.data;
  const mult = Math.pow(2, ev || 0);
  const invG = 1 / Math.max(0.1, gamma || 1);
  const off = offset || 0;
  const lut = new Uint8Array(256);
  for (let v = 0; v < 256; v++) {
    let x = (v / 255) * mult + off;
    if (x < 0) x = 0;
    else if (x > 1) x = 1;
    lut[v] = Math.round(Math.pow(x, invG) * 255);
  }
  for (let i = 0; i < data.length; i += 4) {
    data[i] = lut[data[i]];
    data[i + 1] = lut[data[i + 1]];
    data[i + 2] = lut[data[i + 2]];
  }
  ctx.putImageData(id, 0, 0);
  return c;
}

function seededRng(seed) {
  let a = (seed >>> 0) || 1;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function drawImageCover(ctx, img, w, h) {
  const iw = img.width || 1;
  const ih = img.height || 1;
  const scale = Math.max(w / iw, h / ih);
  const sw = w / scale;
  const sh = h / scale;
  const sx = (iw - sw) / 2;
  const sy = (ih - sh) / 2;
  ctx.drawImage(img, sx, sy, sw, sh, -w / 2, -h / 2, w, h);
}

function drawImageWaveWarped(ctx, img, w, h, phase, m1, m2) {
  const iw = img.width || 1;
  const ih = img.height || 1;
  const scale = Math.max(w / iw, h / ih);
  const sw = w / scale;
  const sh = h / scale;
  const sx0 = (iw - sw) / 2;
  const sy0 = (ih - sh) / 2;
  const slices = 28;
  const amp = (m2 || 1.4) * 14;
  const freq = (m1 || 1.2) * Math.PI * 2;
  for (let i = 0; i < slices; i++) {
    const t0 = i / slices;
    const t1 = (i + 1) / slices;
    const mid = (t0 + t1) * 0.5;
    const dx = Math.sin(mid * freq + phase) * amp;
    const srcY = sy0 + t0 * sh;
    const srcH = (t1 - t0) * sh;
    const dstY = -h / 2 + t0 * h;
    const dstH = (t1 - t0) * h + 1;
    ctx.drawImage(img, sx0, srcY, sw, srcH, -w / 2 + dx, dstY, w, dstH);
  }
}

function getInnerContentBounds(inner, fallbackW, fallbackH) {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  const kids = inner && inner.kids ? inner.kids : [];
  for (let i = 0; i < kids.length; i++) {
    const k = kids[i];
    if (k.tag !== 'shape') continue;
    const sz = getProp(k, 'size', 0, null);
    if (!sz) continue;
    const tr = child(k, 'transform');
    const loc = evalValue(child(tr, 'location'), 0, [fallbackW / 2, fallbackH / 2, 0]);
    const hw = sz[0];
    const hh = sz[1];
    if (loc[0] - hw < minX) minX = loc[0] - hw;
    if (loc[0] + hw > maxX) maxX = loc[0] + hw;
    if (loc[1] - hh < minY) minY = loc[1] - hh;
    if (loc[1] + hh > maxY) maxY = loc[1] + hh;
  }
  if (!isFinite(minX) || maxX <= minX || maxY <= minY) {
    return { x: 0, y: 0, w: fallbackW, h: fallbackH };
  }
  return { x: minX, y: minY, w: maxX - minX, h: maxY - minY };
}

function applyPageCurlOnBuffer(srcCanvas, w, h, curl, p, bounds) {
  const b = bounds || { x: 0, y: 0, w: w, h: h };
  const rawProg = getProp(curl, 'progress', p, [0.2])[0];
  const prog = Math.max(0.05, Math.min(0.85, rawProg));
  const angDeg = getProp(curl, 'angle', p, [36.5])[0];
  const backColNode = (curl.kids || []).find((n) => n.tag === 'property' && n.attrs.name === 'backColor');
  const shineColNode = (curl.kids || []).find((n) => n.tag === 'property' && n.attrs.name === 'shineColor');
  const backAlpha = getProp(curl, 'backAlpha', p, [0.84])[0];
  const dropAlpha = getProp(curl, 'dropShadowAlpha', p, [0.8])[0];

  const out = createCanvas(w, h);
  const ctx = out.getContext('2d');
  const rad = (angDeg * Math.PI) / 180;
  const nx = Math.cos(rad);
  const ny = Math.sin(rad);
  const cx = b.x + b.w * 0.5;
  const cy = b.y + b.h * 0.5;
  const maxProj = Math.abs(nx) * (b.w * 0.5) + Math.abs(ny) * (b.h * 0.5);
  const curlDepth = maxProj * (prog * 1.22);
  const foldDist = maxProj - curlDepth;
  const fx = cx + nx * foldDist;
  const fy = cy + ny * foldDist;
  const tx = -ny;
  const ty = nx;
  const big = Math.max(w, h) * 2.5;

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(fx + tx * big, fy + ty * big);
  ctx.lineTo(fx - tx * big, fy - ty * big);
  ctx.lineTo(fx - tx * big - nx * big, fy - ty * big - ny * big);
  ctx.lineTo(fx + tx * big - nx * big, fy + ty * big - ny * big);
  ctx.closePath();
  ctx.clip();
  ctx.drawImage(srcCanvas, 0, 0);

  const shadowBand = Math.max(16, curlDepth * 0.55);
  const creaseGrad = ctx.createLinearGradient(fx, fy, fx - nx * shadowBand, fy - ny * shadowBand);
  creaseGrad.addColorStop(0, 'rgba(0,0,0,' + (dropAlpha * 0.48).toFixed(2) + ')');
  creaseGrad.addColorStop(0.45, 'rgba(0,0,0,' + (dropAlpha * 0.14).toFixed(2) + ')');
  creaseGrad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = creaseGrad;
  ctx.fillRect(b.x, b.y, b.w, b.h);
  ctx.restore();

  const flap = createCanvas(w, h);
  const fctx = flap.getContext('2d');
  fctx.save();
  fctx.beginPath();
  fctx.moveTo(fx + tx * big, fy + ty * big);
  fctx.lineTo(fx - tx * big, fy - ty * big);
  fctx.lineTo(fx - tx * big + nx * big, fy - ty * big + ny * big);
  fctx.lineTo(fx + tx * big + nx * big, fy + ty * big + ny * big);
  fctx.closePath();
  fctx.clip();
  fctx.drawImage(srcCanvas, 0, 0);
  fctx.globalCompositeOperation = 'source-atop';
  const bc = parseColorRgba(backColNode ? backColNode.attrs.value : '#ff3b516a');
  fctx.fillStyle = 'rgba(' + bc.r + ',' + bc.g + ',' + bc.b + ',' + (backAlpha * 0.42).toFixed(2) + ')';
  fctx.fillRect(b.x, b.y, b.w, b.h);
  const sc = parseColorRgba(shineColNode ? shineColNode.attrs.value : '#ff3a4d62');
  const shineBand = Math.max(20, curlDepth * 0.9);
  const shineGrad = fctx.createLinearGradient(fx, fy, fx + nx * shineBand, fy + ny * shineBand);
  shineGrad.addColorStop(0, 'rgba(255,255,255,0.52)');
  shineGrad.addColorStop(0.35, 'rgba(255,255,255,0.18)');
  shineGrad.addColorStop(0.7, 'rgba(' + sc.r + ',' + sc.g + ',' + sc.b + ',0.16)');
  shineGrad.addColorStop(1, 'rgba(0,0,0,0.28)');
  fctx.fillStyle = shineGrad;
  fctx.fillRect(b.x, b.y, b.w, b.h);
  fctx.restore();

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(fx + tx * big, fy + ty * big);
  ctx.lineTo(fx - tx * big, fy - ty * big);
  ctx.lineTo(fx - tx * big - nx * big, fy - ty * big - ny * big);
  ctx.lineTo(fx + tx * big - nx * big, fy + ty * big - ny * big);
  ctx.closePath();
  ctx.clip();
  ctx.translate(fx, fy);
  ctx.rotate(rad);
  ctx.scale(-0.54, 1);
  ctx.rotate(-rad);
  ctx.translate(-fx, -fy);
  ctx.shadowColor = 'rgba(0,0,0,' + (dropAlpha * 0.65).toFixed(2) + ')';
  ctx.shadowBlur = 16;
  ctx.drawImage(flap, 0, 0);
  ctx.restore();

  return out;
}

function drawShapeLayer(ctx, layer, p, env) {
  const size = getProp(layer, 'size', p, null);
  const fillType = layer.attrs.fillType || 'color';

  if (!size) {
    const d = child(layer, 'path');
    if (d && d.attrs && d.attrs.d) {
      ctx.fillStyle = parseColor(child(layer, 'fillColor') ? child(layer, 'fillColor').attrs.value : '#ffffffff');
      ctx.fill(new Path2D(d.attrs.d));
    }
    return;
  }

  const w = size[0] * 2;
  const h = size[1] * 2;

  const scatter = getEffect(layer, '.repeat.scatter');
  if (scatter) {
    const count = Math.min(24, Math.max(1, Math.round(getProp(scatter, 'count', p, [8])[0])));
    const radius = getProp(scatter, 'radius', p, [1200])[0];
    const evo = getProp(scatter, 'evolution', p, [0])[0];
    const rand = seededRng(Math.round(evo * 10000) + Number(layer.attrs.id || 1));
    ctx.fillStyle = parseColor(child(layer, 'fillColor') ? child(layer, 'fillColor').attrs.value : '#ff000000');
    const span = radius * 1.45;
    for (let i = 0; i < count; i++) {
      const baseX = -span * 0.5 + ((i + 0.5) / count) * span;
      const jitterX = (rand() - 0.5) * (span / count) * 0.7;
      const oy = (rand() - 0.5) * radius * 0.25;
      ctx.fillRect(baseX + jitterX - w / 2, oy - h / 2, w, h);
    }
    return;
  }

  if (fillType === 'media') {
    const uri = layer.attrs.fillImage || '';
    let img = env.mediaMap.get(uri);
    if (!img) return;
    const chroma = getEffect(layer, '.chromakey');
    const solid = getEffect(layer, '.solidcolor');
    const expo = getEffect(layer, '.exposure');
    const cacheKey = uri + (chroma ? ':ck' : '') + (solid ? ':sc' : '') + (expo ? ':ex' : '');
    if (env.fxCache.has(cacheKey)) {
      img = env.fxCache.get(cacheKey);
    } else {
      if (chroma) {
        const keyNode = (chroma.kids || []).find((n) => n.tag === 'property' && n.attrs.name === 'keyColor');
        const thr = getProp(chroma, 'threshold', 0, [0.08])[0];
        const fea = getProp(chroma, 'feather', 0, [0.05])[0];
        img = makeChromaKeyed(img, keyNode ? keyNode.attrs.value : '#ffffffff', thr, fea);
      }
      if (solid) {
        const colNode = (solid.kids || []).find((n) => n.tag === 'property' && n.attrs.name === 'color');
        img = makeSolidTinted(img, colNode ? colNode.attrs.value : '#ff000000');
      }
      if (expo) {
        const ev = getProp(expo, 'exposure', 0, [0])[0];
        const gm = getProp(expo, 'gamma', 0, [1])[0];
        const of = getProp(expo, 'offset', 0, [0])[0];
        img = makeExposureAdjusted(img, ev, gm, of);
      }
      env.fxCache.set(cacheKey, img);
    }
    const wave = getEffect(layer, '.wavewarp2');
    if (wave) {
      const phase = getProp(wave, 'phase', p, [0])[0];
      const m1 = getProp(wave, 'm1', p, [1.2])[0];
      const m2 = getProp(wave, 'm2', p, [1.4])[0];
      drawImageWaveWarped(ctx, img, w, h, phase, m1, m2);
      return;
    }
    drawImageCover(ctx, img, w, h);
    return;
  }

  if (fillType === 'gradient') {
    const gr = child(layer, 'gradient');
    const scHex = gr && gr.attrs ? gr.attrs.startColor : '#fff4b446';
    const ecHex = gr && gr.attrs ? gr.attrs.endColor : '#ff000000';
    const st = gr && gr.attrs && gr.attrs.start ? nums(gr.attrs.start) : [0, 0];
    const en = gr && gr.attrs && gr.attrs.end ? nums(gr.attrs.end) : [1, 1];
    const g = ctx.createLinearGradient(
      -w / 2 + st[0] * w,
      -h / 2 + st[1] * h,
      -w / 2 + en[0] * w,
      -h / 2 + en[1] * h
    );
    g.addColorStop(0, parseColor(scHex));
    g.addColorStop(1, parseColor(ecHex));
    ctx.fillStyle = g;
    ctx.fillRect(-w / 2, -h / 2, w, h);
    return;
  }

  const fillNode = child(layer, 'fillColor');
  ctx.fillStyle = parseColor(fillNode && fillNode.attrs ? fillNode.attrs.value : '#ffffffff');
  if (layer.attrs.s === '.circle') {
    ctx.beginPath();
    ctx.ellipse(0, 0, w / 2, h / 2, 0, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillRect(-w / 2, -h / 2, w, h);
  }
}

function drawTextLayer(ctx, layer) {
  const fontAttr = String(layer.attrs.font || '');
  const isDisplay = /FrizenLand/i.test(fontAttr);
  const family = isDisplay ? 'Typo2Display, serif' : 'Typo2Bold, sans-serif';
  const rawSize = Number(layer.attrs.size || 18);
  const px = rawSize * 2.55;
  const align = layer.attrs.align || 'center';
  const fillNode = child(layer, 'fillColor');
  const contentNode = child(layer, 'content');
  const text = contentNode ? contentNode.text : '';

  ctx.font = (isDisplay ? 'italic ' : 'bold ') + px.toFixed(1) + 'px ' + family;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = parseColor(fillNode && fillNode.attrs ? fillNode.attrs.value : '#ffffffff');
  ctx.fillText(text, 0, 0);
}

function createPool(w, h) {
  const free = [];
  return {
    get() {
      const canvas = free.pop() || createCanvas(w, h);
      const ctx = canvas.getContext('2d');
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
      ctx.filter = 'none';
      ctx.shadowBlur = 0;
      ctx.shadowColor = 'transparent';
      ctx.clearRect(0, 0, w, h);
      return { canvas: canvas, ctx: ctx };
    },
    put(item) {
      free.push(item.canvas);
    }
  };
}

function drawScene(ctx, scene, time, env, outW, outH, isInner) {
  const sceneW = Number(scene.attrs.width || 1280);
  const sceneH = Number(scene.attrs.height || 720);
  const total = Number(scene.attrs.totalTime || 30599);
  const t = (isInner || scene.attrs.retime === 'freeze')
    ? Math.max(0, Math.min(time, total - 1))
    : time;
  const layers = scene.kids.filter((n) => LAYERS.has(n.tag));
  const byId = new Map(layers.map((n) => [n.attrs.id, n]));

  for (let i = 0; i < layers.length; i++) {
    const layer = layers[i];
    if (layer.tag === 'nullobj' || layer.attrs.hidden === 'true') continue;
    const tm = timingOf(layer, t);
    if (!tm.on) continue;
    const alpha = opacityOf(layer, tm.p);
    if (alpha <= 0.004) continue;

    const wt = resolveWorldTransform(layer, byId, t, sceneW, sceneH);
    if (!wt) continue;

    const blur = getEffect(layer, '.gaussianblur');
    const curl = getEffect(layer, '.pagecurl');
    const shadowNode = child(layer, 'shadow');
    const blend = layer.attrs.blending || '';
    const isGroup = layer.tag === 'embedScene';

    let blurPx = 0;
    if (blur) {
      const str = getProp(blur, 'strength', tm.p, [0])[0];
      if (str > 0.001) blurPx = Math.min(36, str * 140 * env.scaleK);
    }

    const needsBuffer = Boolean(blurPx > 0.5 || blend || (isGroup && (alpha < 0.99 || shadowNode || curl)));
    const buf = needsBuffer ? env.pool.get() : null;
    const target = buf ? buf.ctx : ctx;

    target.save();
    if (buf) target.setTransform(ctx.getTransform());
    target.translate(wt.x, wt.y);
    if (wt.r) target.rotate((wt.r * Math.PI) / 180);
    target.scale(wt.sx, wt.sy);
    if (wt.px || wt.py) target.translate(-wt.px, -wt.py);

    if (shadowNode && !buf) {
      const sSizeNode = child(shadowNode, 'size');
      const sSize = sSizeNode && sSizeNode.attrs ? Number(sSizeNode.attrs.value || 14) : 14;
      target.shadowColor = 'rgba(0,0,0,0.62)';
      target.shadowBlur = sSize * 1.5 * env.scaleK;
      target.shadowOffsetX = 0;
      target.shadowOffsetY = sSize * 0.25 * env.scaleK;
    }

    if (!buf) target.globalAlpha *= alpha;

    if (isGroup) {
      const inner = child(layer, 'scene');
      if (inner) {
        const iw = Number(inner.attrs.width || 1280);
        const ih = Number(inner.attrs.height || 720);
        const innerT = t - tm.start + Number(layer.attrs.inTime || 0);
        if (curl) {
          const gCanvas = createCanvas(iw, ih);
          const gCtx = gCanvas.getContext('2d');
          drawScene(gCtx, inner, innerT, env, iw, ih, true);
          const bounds = getInnerContentBounds(inner, iw, ih);
          const curled = applyPageCurlOnBuffer(gCanvas, iw, ih, curl, tm.p, bounds);
          target.drawImage(curled, -iw / 2, -ih / 2);
        } else {
          target.translate(-iw / 2, -ih / 2);
          drawScene(target, inner, innerT, env, outW, outH, true);
        }
      }
    } else if (layer.tag === 'shape') {
      drawShapeLayer(target, layer, tm.p, env);
    } else if (layer.tag === 'text') {
      drawTextLayer(target, layer);
    }
    target.restore();

    if (buf) {
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.globalAlpha = alpha;
      if (blend === 'overlay') ctx.globalCompositeOperation = 'overlay';
      else if (blend === 'soft-overlay') ctx.globalCompositeOperation = 'soft-light';
      else if (blend === 'mask') ctx.globalCompositeOperation = 'destination-in';
      else if (blend === 'exclude') ctx.globalCompositeOperation = 'destination-out';
      if (blurPx > 0.5) ctx.filter = 'blur(' + blurPx.toFixed(1) + 'px)';
      if (shadowNode) {
        const sSizeNode = child(shadowNode, 'size');
        const sSize = sSizeNode && sSizeNode.attrs ? Number(sSizeNode.attrs.value || 14) : 14;
        ctx.shadowColor = 'rgba(0,0,0,0.62)';
        ctx.shadowBlur = sSize * 1.5 * env.scaleK;
        ctx.shadowOffsetX = 0;
        ctx.shadowOffsetY = sSize * 0.25 * env.scaleK;
      }
      ctx.drawImage(buf.canvas, 0, 0);
      ctx.restore();
      env.pool.put(buf);
    }
  }
}

function applyCustomTexts(scene, customTexts) {
  if (!customTexts || !customTexts.length) return;
  for (let i = 0; i < TEXT_LAYER_IDS.length && i < customTexts.length; i++) {
    const val = String(customTexts[i] || '').trim();
    if (!val) continue;
    const node = scene.kids.find((n) => n.tag === 'text' && n.attrs && n.attrs.id === TEXT_LAYER_IDS[i]);
    if (node) {
      const content = child(node, 'content');
      if (content) content.text = val;
    }
  }
}

function applyWallPhotos(scene, mediaMap, userPhotos) {
  if (!userPhotos || !userPhotos.length) return;
  const wallPool = userPhotos.length > USER_POLAROID_SLOTS.length
    ? userPhotos.slice(USER_POLAROID_SLOTS.length)
    : userPhotos;
  for (let i = 0; i < GROUP3_WALL_IDS.length; i++) {
    const gid = GROUP3_WALL_IDS[i];
    const group = scene.kids.find((n) => n.tag === 'embedScene' && n.attrs && n.attrs.id === gid);
    if (!group) continue;
    const inner = child(group, 'scene');
    if (!inner || !inner.kids) continue;
    const uri = 'user:wall_' + i;
    mediaMap.set(uri, wallPool[i % wallPool.length]);
    for (let j = 0; j < inner.kids.length; j++) {
      const k = inner.kids[j];
      if (k.tag === 'shape' && k.attrs && k.attrs.id === '102408979') {
        k.attrs.fillType = 'media';
        k.attrs.fillImage = uri;
      } else if (k.tag === 'text' && k.attrs && k.attrs.id === '102408980') {
        k.attrs.hidden = 'true';
      }
    }
  }
}

async function findFfmpeg() {
  const bins = [process.env.FFMPEG_PATH, 'ffmpeg'];
  try {
    const mod = await import('ffmpeg-static');
    const p = mod.default || mod;
    if (typeof p === 'string' && fs.existsSync(p)) bins.push(p);
  } catch (_err) {}
  const found = bins.filter(Boolean).find((b) => spawnSync(b, ['-version']).status === 0);
  if (!found) throw new Error('ffmpeg tidak ditemukan di server.');
  return found;
}

async function renderTypography2(options) {
  const bundle = await loadPresetBundle();
  const photoCache = new Map();
  const userPhotos = [];
  for (let i = 0; i < options.photoUrls.length; i++) {
    const u = options.photoUrls[i];
    if (!photoCache.has(u)) {
      photoCache.set(u, await loadPhoto(u));
    }
    userPhotos.push(photoCache.get(u));
  }

  const mediaMap = new Map();

  for (const [uri, img] of bundle.elements.entries()) {
    mediaMap.set(uri, img);
  }

  for (let i = 0; i < USER_POLAROID_SLOTS.length; i++) {
    mediaMap.set(USER_POLAROID_SLOTS[i], userPhotos[i % userPhotos.length]);
  }

  const customBgs = [];
  if (options.bgUrls && options.bgUrls.length) {
    for (let i = 0; i < options.bgUrls.length; i++) {
      customBgs.push(await loadPhoto(options.bgUrls[i]));
    }
  }

  for (let i = 0; i < SCENE_BG_SLOTS.length; i++) {
    const bgSlot = SCENE_BG_SLOTS[i];
    if (customBgs[i]) {
      mediaMap.set(bgSlot.uri, customBgs[i]);
    } else if (bundle.backgrounds.has(bgSlot.uri)) {
      mediaMap.set(bgSlot.uri, bundle.backgrounds.get(bgSlot.uri));
    } else {
      mediaMap.set(bgSlot.uri, userPhotos[i % userPhotos.length]);
    }
  }

  const scene = parseXml(PRESET_XML);
  if (!scene) throw new Error('XML preset tidak valid.');
  applyCustomTexts(scene, options.customTexts);
  applyWallPhotos(scene, mediaMap, userPhotos);

  const outW = CONFIG.width;
  const outH = CONFIG.height;
  const fps = CONFIG.fps;
  const scaleK = outW / Number(scene.attrs.width || 1280);
  const totalMs = Number(scene.attrs.totalTime || 30599);
  const totalFrames = Math.floor((totalMs / 1000) * fps);

  const env = {
    mediaMap: mediaMap,
    fxCache: new Map(),
    pool: createPool(outW, outH),
    scaleK: scaleK
  };

  const canvas = createCanvas(outW, outH);
  const ctx = canvas.getContext('2d');
  const stamp = Date.now() + '_' + Math.random().toString(36).slice(2, 7);
  const outPath = path.join(os.tmpdir(), 'typo2_' + stamp + '.mp4');
  let audioPath = null;

  const chosenAudio = options.audioBuffer && options.audioBuffer.length
    ? options.audioBuffer
    : (options.audioUrl ? await downloadUrl(options.audioUrl, '*/*') : bundle.audioBuffer);

  if (chosenAudio && chosenAudio.length) {
    audioPath = path.join(os.tmpdir(), 'typo2_aud_' + stamp + '.mp4');
    fs.writeFileSync(audioPath, chosenAudio);
  }

  const ffArgs = [
    '-y', '-loglevel', 'error',
    '-f', 'rawvideo', '-pix_fmt', 'rgba',
    '-s', outW + 'x' + outH, '-r', String(fps), '-i', '-'
  ];
  if (audioPath) {
    ffArgs.push('-i', audioPath, '-map', '0:v:0', '-map', '1:a:0', '-c:a', 'aac', '-b:a', '128k', '-shortest');
  }
  ffArgs.push(
    '-c:v', 'libx264', '-preset', CONFIG.preset, '-crf', String(CONFIG.crf),
    '-pix_fmt', 'yuv420p', '-movflags', '+faststart', outPath
  );

  const ffmpeg = spawn(await findFfmpeg(), ffArgs);
  let stderr = '';
  ffmpeg.stderr.on('data', (d) => { stderr += d; });
  ffmpeg.stdin.on('error', () => {});

  const done = new Promise((resolve, reject) => {
    ffmpeg.on('error', reject);
    ffmpeg.on('close', (code) => {
      if (code === 0) resolve();
      else reject(new Error(stderr.trim() || 'ffmpeg gagal (exit ' + code + ')'));
    });
  });
  done.catch(() => {});

  try {
    const bg = parseColor(scene.attrs.bgcolor || '#ff000000');
    for (let i = 0; i < totalFrames && ffmpeg.exitCode === null; i++) {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, outW, outH);
      ctx.save();
      ctx.scale(scaleK, scaleK);
      drawScene(ctx, scene, (i * 1000) / fps, env, outW, outH, false);
      ctx.restore();

      const ok = ffmpeg.stdin.write(Buffer.from(canvas.data()));
      if (!ok) {
        await Promise.race([new Promise((r) => ffmpeg.stdin.once('drain', r)), done]);
      }
      if (i % 15 === 0) await new Promise((r) => setImmediate(r));
    }
    ffmpeg.stdin.end();
    await done;
    return {
      buffer: fs.readFileSync(outPath),
      stats: {
        elements: bundle.elements.size,
        backgrounds: bundle.backgrounds.size,
        hasAudio: Boolean(audioPath)
      }
    };
  } finally {
    ffmpeg.kill();
    try { if (fs.existsSync(outPath)) fs.unlinkSync(outPath); } catch (_err) {}
    try { if (audioPath && fs.existsSync(audioPath)) fs.unlinkSync(audioPath); } catch (_err) {}
  }
}

function parseArgs(rawText) {
  let text = String(rawText || '').trim();
  let customTexts = [];
  let audioUrl = '';
  let bgUrls = [];

  const teksMatch = text.match(/--teks\s+([^\n]+?)(?=\s--|$)/i);
  if (teksMatch) {
    customTexts = teksMatch[1].split(';').map((s) => s.trim());
    text = text.replace(teksMatch[0], '').trim();
  }
  const bgMatch = text.match(/--bg\s+([^\n]+?)(?=\s--|$)/i);
  if (bgMatch) {
    bgUrls = bgMatch[1]
      .split('|')
      .map((s) => s.trim())
      .filter((u) => /^https?:\/\//i.test(u))
      .slice(0, 4);
    text = text.replace(bgMatch[0], '').trim();
  }
  const audMatch = text.match(/--audio\s+(\S+)/i);
  if (audMatch) {
    audioUrl = audMatch[1].trim();
    text = text.replace(audMatch[0], '').trim();
  }

  const normalized = text.replace(/(https?:\/\/)/gi, '|$1');
  const photoUrls = normalized
    .split(/[|\s]+/)
    .map((s) => s.trim())
    .filter((u) => /^https?:\/\//i.test(u))
    .slice(0, CONFIG.maxPhotos);

  return { photoUrls: photoUrls, bgUrls: bgUrls, customTexts: customTexts, audioUrl: audioUrl };
}

let renderQueue = Promise.resolve();

const handler = async (m, ctx = {}) => {
  const sock = ctx.sock || ctx.conn || null;
  const prefix = ctx.prefix || ctx.usedPrefix || m.prefix || '.';
  const cmd = ctx.command || m.command || 'typography2';
  const rawText = String(ctx.text !== undefined ? ctx.text : (m.text || '')).trim();
  const parsed = parseArgs(rawText);

  if (!parsed.photoUrls.length) {
    await react(sock, m, '🌿');
    return reply(sock, m, nahidaText(
      'kirim 1 sampai 11 link foto dipisah | (url 1-2 untuk polaroid utama, url 3-11 untuk 9 polaroid dinding terakhir; kalau kurang otomatis diulang).',
      [
        ['cara pakai', '`' + prefix + cmd + ' url1|url2`'],
        ['ganti background', 'opsional `--bg bg1|bg2|bg3|bg4`'],
        ['custom teks', '`' + prefix + cmd + ' url1|url2 --teks teks1;teks2;teks3;teks4`'],
        ['audio custom', 'reply audio atau tambah `--audio <url>`']
      ],
      'typography 2'
    ));
  }

  await react(sock, m, '⏳');
  await reply(sock, m, nahidaText(
    'aku sedang mengambil aset preset dan merender video typography 2 kamu, tunggu sebentar ya.',
    [
      ['jumlah foto', String(parsed.photoUrls.length) + ' url'],
      ['resolusi', String(CONFIG.width) + 'x' + String(CONFIG.height) + ' @ ' + String(CONFIG.fps) + 'fps']
    ],
    'typography 2'
  ));

  const runJob = async () => {
    const audioBuffer = await extractQuotedAudio(m);
    const result = await renderTypography2({
      photoUrls: parsed.photoUrls,
      bgUrls: parsed.bgUrls,
      customTexts: parsed.customTexts,
      audioUrl: parsed.audioUrl,
      audioBuffer: audioBuffer
    });
    const captionDetails = [
      ['aset elemen', String(result.stats.elements) + '/4'],
      ['background preset', String(result.stats.backgrounds) + '/4'],
      ['audio', result.stats.hasAudio ? 'terpasang' : 'tidak tersedia']
    ];
    await sock.sendMessage(
      m.chat,
      {
        video: result.buffer,
        mimetype: 'video/mp4',
        caption: nahidaText('ini video typography 2 kamu sudah selesai dirender ya.', captionDetails, 'typography 2')
      },
      { quoted: resolveQuoted(m) }
    );
    await react(sock, m, '✅');
  };

  try {
    const job = renderQueue.then(runJob);
    renderQueue = job.catch(() => {});
    await job;
  } catch (err) {
    console.error('[typography2] error:', err);
    await react(sock, m, '❌');
    return reply(sock, m, nahidaText(
      'maaf ya, render typography 2 belum berhasil.',
      [['alasan', (err && err.message) || String(err)]],
      'typography 2'
    ));
  }
};

handler.command = ['typography2', 'typo2'];
handler.tags = ['maker'];
handler.description = 'Render preset Alight Motion XML (typography2) lengkap dengan elemen, efek, dan audio asli dari link share AM';
handler.cooldown = 10;
handler.limit = 1;

export default handler;
