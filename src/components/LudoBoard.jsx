import React from 'react';
import { View } from 'react-native';
import Svg, { G, Path, Rect, Circle, Polygon } from 'react-native-svg';

export default function LudoBoard({ children }) {
  return (
    <View style={{ width: '100%', aspectRatio: 1 }}>
      <Svg width="100%" height="100%" viewBox="-18 -18 1536 1536">
<Rect x="-18" y="-18" width="1536" height="1536" rx="55" fill="#5b3413"/>
<Rect x="0" y="0" width="1500" height="1500" fill="#fbfaf7"/>
{/* four bases */}
<Rect x="0" y="0" width="600" height="600" fill="#C9232B"/>
<Rect x="95" y="95" width="410" height="410" rx="27" fill="#fffdf9" stroke="#8f1414" strokeWidth="6"/>
<Rect x="145" y="145" width="310" height="310" rx="12" fill="none" stroke="#8f1414" strokeWidth="3"/>
<Circle cx="160" cy="160" r="47" fill="#8f1414"/>
<Circle cx="160" cy="160" r="38" fill="#ffffff"/>
<Circle cx="160" cy="160" r="29" fill="#d32a2a"/>
<Circle cx="160" cy="160" r="12" fill="#ffffff"/>
<Circle cx="160" cy="440" r="47" fill="#8f1414"/>
<Circle cx="160" cy="440" r="38" fill="#ffffff"/>
<Circle cx="160" cy="440" r="29" fill="#d32a2a"/>
<Circle cx="160" cy="440" r="12" fill="#ffffff"/>
<Circle cx="440" cy="160" r="47" fill="#8f1414"/>
<Circle cx="440" cy="160" r="38" fill="#ffffff"/>
<Circle cx="440" cy="160" r="29" fill="#d32a2a"/>
<Circle cx="440" cy="160" r="12" fill="#ffffff"/>
<Circle cx="440" cy="440" r="47" fill="#8f1414"/>
<Circle cx="440" cy="440" r="38" fill="#ffffff"/>
<Circle cx="440" cy="440" r="29" fill="#d32a2a"/>
<Circle cx="440" cy="440" r="12" fill="#ffffff"/>
<Rect x="900" y="0" width="600" height="600" fill="#0865B5"/>
<Rect x="995" y="95" width="410" height="410" rx="27" fill="#fffdf9" stroke="#063b78" strokeWidth="6"/>
<Rect x="1045" y="145" width="310" height="310" rx="12" fill="none" stroke="#063b78" strokeWidth="3"/>
<Circle cx="1060" cy="160" r="47" fill="#063b78"/>
<Circle cx="1060" cy="160" r="38" fill="#ffffff"/>
<Circle cx="1060" cy="160" r="29" fill="#0765bd"/>
<Circle cx="1060" cy="160" r="12" fill="#ffffff"/>
<Circle cx="1060" cy="440" r="47" fill="#063b78"/>
<Circle cx="1060" cy="440" r="38" fill="#ffffff"/>
<Circle cx="1060" cy="440" r="29" fill="#0765bd"/>
<Circle cx="1060" cy="440" r="12" fill="#ffffff"/>
<Circle cx="1340" cy="160" r="47" fill="#063b78"/>
<Circle cx="1340" cy="160" r="38" fill="#ffffff"/>
<Circle cx="1340" cy="160" r="29" fill="#0765bd"/>
<Circle cx="1340" cy="160" r="12" fill="#ffffff"/>
<Circle cx="1340" cy="440" r="47" fill="#063b78"/>
<Circle cx="1340" cy="440" r="38" fill="#ffffff"/>
<Circle cx="1340" cy="440" r="29" fill="#0765bd"/>
<Circle cx="1340" cy="440" r="12" fill="#ffffff"/>
<Rect x="0" y="900" width="600" height="600" fill="#07883D"/>
<Rect x="95" y="995" width="410" height="410" rx="27" fill="#fffdf9" stroke="#066229" strokeWidth="6"/>
<Rect x="145" y="1045" width="310" height="310" rx="12" fill="none" stroke="#066229" strokeWidth="3"/>
<Circle cx="160" cy="1060" r="47" fill="#066229"/>
<Circle cx="160" cy="1060" r="38" fill="#ffffff"/>
<Circle cx="160" cy="1060" r="29" fill="#078a36"/>
<Circle cx="160" cy="1060" r="12" fill="#ffffff"/>
<Circle cx="160" cy="1340" r="47" fill="#066229"/>
<Circle cx="160" cy="1340" r="38" fill="#ffffff"/>
<Circle cx="160" cy="1340" r="29" fill="#078a36"/>
<Circle cx="160" cy="1340" r="12" fill="#ffffff"/>
<Circle cx="440" cy="1060" r="47" fill="#066229"/>
<Circle cx="440" cy="1060" r="38" fill="#ffffff"/>
<Circle cx="440" cy="1060" r="29" fill="#078a36"/>
<Circle cx="440" cy="1060" r="12" fill="#ffffff"/>
<Circle cx="440" cy="1340" r="47" fill="#066229"/>
<Circle cx="440" cy="1340" r="38" fill="#ffffff"/>
<Circle cx="440" cy="1340" r="29" fill="#078a36"/>
<Circle cx="440" cy="1340" r="12" fill="#ffffff"/>
<Rect x="900" y="900" width="600" height="600" fill="#F3B400"/>
<Rect x="995" y="995" width="410" height="410" rx="27" fill="#fffdf9" stroke="#b47b05" strokeWidth="6"/>
<Rect x="1045" y="1045" width="310" height="310" rx="12" fill="none" stroke="#b47b05" strokeWidth="3"/>
<Circle cx="1060" cy="1060" r="47" fill="#b47b05"/>
<Circle cx="1060" cy="1060" r="38" fill="#ffffff"/>
<Circle cx="1060" cy="1060" r="29" fill="#f5b301"/>
<Circle cx="1060" cy="1060" r="12" fill="#ffffff"/>
<Circle cx="1060" cy="1340" r="47" fill="#b47b05"/>
<Circle cx="1060" cy="1340" r="38" fill="#ffffff"/>
<Circle cx="1060" cy="1340" r="29" fill="#f5b301"/>
<Circle cx="1060" cy="1340" r="12" fill="#ffffff"/>
<Circle cx="1340" cy="1060" r="47" fill="#b47b05"/>
<Circle cx="1340" cy="1060" r="38" fill="#ffffff"/>
<Circle cx="1340" cy="1060" r="29" fill="#f5b301"/>
<Circle cx="1340" cy="1060" r="12" fill="#ffffff"/>
<Circle cx="1340" cy="1340" r="47" fill="#b47b05"/>
<Circle cx="1340" cy="1340" r="38" fill="#ffffff"/>
<Circle cx="1340" cy="1340" r="29" fill="#f5b301"/>
<Circle cx="1340" cy="1340" r="12" fill="#ffffff"/>
{/* 72 path squares */}
<Rect x="600" y="0" width="100" height="100" fill="#fbfaf7" stroke="#77736c" strokeWidth="2"/>
<Rect x="700" y="0" width="100" height="100" fill="#fbfaf7" stroke="#77736c" strokeWidth="2"/>
<Rect x="800" y="0" width="100" height="100" fill="#fbfaf7" stroke="#77736c" strokeWidth="2"/>
<Rect x="600" y="100" width="100" height="100" fill="#fbfaf7" stroke="#77736c" strokeWidth="2"/>
<Rect x="700" y="100" width="100" height="100" fill="#9dd0f7" stroke="#77736c" strokeWidth="2"/>
<Rect x="800" y="100" width="100" height="100" fill="#fbfaf7" stroke="#77736c" strokeWidth="2"/>
<Rect x="600" y="200" width="100" height="100" fill="#fbfaf7" stroke="#77736c" strokeWidth="2"/>
<Rect x="700" y="200" width="100" height="100" fill="#9dd0f7" stroke="#77736c" strokeWidth="2"/>
<Rect x="800" y="200" width="100" height="100" fill="#fbfaf7" stroke="#77736c" strokeWidth="2"/>
<Rect x="600" y="300" width="100" height="100" fill="#fbfaf7" stroke="#77736c" strokeWidth="2"/>
<Rect x="700" y="300" width="100" height="100" fill="#9dd0f7" stroke="#77736c" strokeWidth="2"/>
<Rect x="800" y="300" width="100" height="100" fill="#fbfaf7" stroke="#77736c" strokeWidth="2"/>
<Rect x="600" y="400" width="100" height="100" fill="#fbfaf7" stroke="#77736c" strokeWidth="2"/>
<Rect x="700" y="400" width="100" height="100" fill="#9dd0f7" stroke="#77736c" strokeWidth="2"/>
<Rect x="800" y="400" width="100" height="100" fill="#fbfaf7" stroke="#77736c" strokeWidth="2"/>
<Rect x="600" y="500" width="100" height="100" fill="#fbfaf7" stroke="#77736c" strokeWidth="2"/>
<Rect x="700" y="500" width="100" height="100" fill="#9dd0f7" stroke="#77736c" strokeWidth="2"/>
<Rect x="800" y="500" width="100" height="100" fill="#fbfaf7" stroke="#77736c" strokeWidth="2"/>
<Rect x="0" y="600" width="100" height="100" fill="#fbfaf7" stroke="#77736c" strokeWidth="2"/>
<Rect x="100" y="600" width="100" height="100" fill="#fbfaf7" stroke="#77736c" strokeWidth="2"/>
<Rect x="200" y="600" width="100" height="100" fill="#fbfaf7" stroke="#77736c" strokeWidth="2"/>
<Rect x="300" y="600" width="100" height="100" fill="#fbfaf7" stroke="#77736c" strokeWidth="2"/>
<Rect x="400" y="600" width="100" height="100" fill="#fbfaf7" stroke="#77736c" strokeWidth="2"/>
<Rect x="500" y="600" width="100" height="100" fill="#fbfaf7" stroke="#77736c" strokeWidth="2"/>
<Rect x="900" y="600" width="100" height="100" fill="#fbfaf7" stroke="#77736c" strokeWidth="2"/>
<Rect x="1000" y="600" width="100" height="100" fill="#fbfaf7" stroke="#77736c" strokeWidth="2"/>
<Rect x="1100" y="600" width="100" height="100" fill="#fbfaf7" stroke="#77736c" strokeWidth="2"/>
<Rect x="1200" y="600" width="100" height="100" fill="#fbfaf7" stroke="#77736c" strokeWidth="2"/>
<Rect x="1300" y="600" width="100" height="100" fill="#fbfaf7" stroke="#77736c" strokeWidth="2"/>
<Rect x="1400" y="600" width="100" height="100" fill="#fbfaf7" stroke="#77736c" strokeWidth="2"/>
<Rect x="0" y="700" width="100" height="100" fill="#fbfaf7" stroke="#77736c" strokeWidth="2"/>
<Rect x="100" y="700" width="100" height="100" fill="#f3a0a0" stroke="#77736c" strokeWidth="2"/>
<Rect x="200" y="700" width="100" height="100" fill="#f3a0a0" stroke="#77736c" strokeWidth="2"/>
<Rect x="300" y="700" width="100" height="100" fill="#f3a0a0" stroke="#77736c" strokeWidth="2"/>
<Rect x="400" y="700" width="100" height="100" fill="#f3a0a0" stroke="#77736c" strokeWidth="2"/>
<Rect x="500" y="700" width="100" height="100" fill="#f3a0a0" stroke="#77736c" strokeWidth="2"/>
<Rect x="900" y="700" width="100" height="100" fill="#ffe08a" stroke="#77736c" strokeWidth="2"/>
<Rect x="1000" y="700" width="100" height="100" fill="#ffe08a" stroke="#77736c" strokeWidth="2"/>
<Rect x="1100" y="700" width="100" height="100" fill="#ffe08a" stroke="#77736c" strokeWidth="2"/>
<Rect x="1200" y="700" width="100" height="100" fill="#ffe08a" stroke="#77736c" strokeWidth="2"/>
<Rect x="1300" y="700" width="100" height="100" fill="#ffe08a" stroke="#77736c" strokeWidth="2"/>
<Rect x="1400" y="700" width="100" height="100" fill="#fbfaf7" stroke="#77736c" strokeWidth="2"/>
<Rect x="0" y="800" width="100" height="100" fill="#fbfaf7" stroke="#77736c" strokeWidth="2"/>
<Rect x="100" y="800" width="100" height="100" fill="#fbfaf7" stroke="#77736c" strokeWidth="2"/>
<Rect x="200" y="800" width="100" height="100" fill="#fbfaf7" stroke="#77736c" strokeWidth="2"/>
<Rect x="300" y="800" width="100" height="100" fill="#fbfaf7" stroke="#77736c" strokeWidth="2"/>
<Rect x="400" y="800" width="100" height="100" fill="#fbfaf7" stroke="#77736c" strokeWidth="2"/>
<Rect x="500" y="800" width="100" height="100" fill="#fbfaf7" stroke="#77736c" strokeWidth="2"/>
<Rect x="900" y="800" width="100" height="100" fill="#fbfaf7" stroke="#77736c" strokeWidth="2"/>
<Rect x="1000" y="800" width="100" height="100" fill="#fbfaf7" stroke="#77736c" strokeWidth="2"/>
<Rect x="1100" y="800" width="100" height="100" fill="#fbfaf7" stroke="#77736c" strokeWidth="2"/>
<Rect x="1200" y="800" width="100" height="100" fill="#fbfaf7" stroke="#77736c" strokeWidth="2"/>
<Rect x="1300" y="800" width="100" height="100" fill="#fbfaf7" stroke="#77736c" strokeWidth="2"/>
<Rect x="1400" y="800" width="100" height="100" fill="#fbfaf7" stroke="#77736c" strokeWidth="2"/>
<Rect x="600" y="900" width="100" height="100" fill="#fbfaf7" stroke="#77736c" strokeWidth="2"/>
<Rect x="700" y="900" width="100" height="100" fill="#a3e3b8" stroke="#77736c" strokeWidth="2"/>
<Rect x="800" y="900" width="100" height="100" fill="#fbfaf7" stroke="#77736c" strokeWidth="2"/>
<Rect x="600" y="1000" width="100" height="100" fill="#fbfaf7" stroke="#77736c" strokeWidth="2"/>
<Rect x="700" y="1000" width="100" height="100" fill="#a3e3b8" stroke="#77736c" strokeWidth="2"/>
<Rect x="800" y="1000" width="100" height="100" fill="#fbfaf7" stroke="#77736c" strokeWidth="2"/>
<Rect x="600" y="1100" width="100" height="100" fill="#fbfaf7" stroke="#77736c" strokeWidth="2"/>
<Rect x="700" y="1100" width="100" height="100" fill="#a3e3b8" stroke="#77736c" strokeWidth="2"/>
<Rect x="800" y="1100" width="100" height="100" fill="#fbfaf7" stroke="#77736c" strokeWidth="2"/>
<Rect x="600" y="1200" width="100" height="100" fill="#fbfaf7" stroke="#77736c" strokeWidth="2"/>
<Rect x="700" y="1200" width="100" height="100" fill="#a3e3b8" stroke="#77736c" strokeWidth="2"/>
<Rect x="800" y="1200" width="100" height="100" fill="#fbfaf7" stroke="#77736c" strokeWidth="2"/>
<Rect x="600" y="1300" width="100" height="100" fill="#fbfaf7" stroke="#77736c" strokeWidth="2"/>
<Rect x="700" y="1300" width="100" height="100" fill="#a3e3b8" stroke="#77736c" strokeWidth="2"/>
<Rect x="800" y="1300" width="100" height="100" fill="#fbfaf7" stroke="#77736c" strokeWidth="2"/>
<Rect x="600" y="1400" width="100" height="100" fill="#fbfaf7" stroke="#77736c" strokeWidth="2"/>
<Rect x="700" y="1400" width="100" height="100" fill="#fbfaf7" stroke="#77736c" strokeWidth="2"/>
<Rect x="800" y="1400" width="100" height="100" fill="#fbfaf7" stroke="#77736c" strokeWidth="2"/>
{/* 8 stars */}
<Circle cx="150" cy="650" r="37" fill="#fff" stroke="#d32a2a" strokeWidth="6"/>
<Polygon points="150.0,623.0 156.5,641.1 175.7,641.7 160.5,653.4 165.9,671.8 150.0,661.0 134.1,671.8 139.5,653.4 124.3,641.7 143.5,641.1" fill="#d32a2a"/>
<Circle cx="250" cy="850" r="37" fill="#fff" stroke="#d32a2a" strokeWidth="6"/>
<Polygon points="250.0,823.0 256.5,841.1 275.7,841.7 260.5,853.4 265.9,871.8 250.0,861.0 234.1,871.8 239.5,853.4 224.3,841.7 243.5,841.1" fill="#d32a2a"/>
<Circle cx="850" cy="150" r="37" fill="#fff" stroke="#0765bd" strokeWidth="6"/>
<Polygon points="850.0,123.0 856.5,141.1 875.7,141.7 860.5,153.4 865.9,171.8 850.0,161.0 834.1,171.8 839.5,153.4 824.3,141.7 843.5,141.1" fill="#0765bd"/>
<Circle cx="650" cy="250" r="37" fill="#fff" stroke="#0765bd" strokeWidth="6"/>
<Polygon points="650.0,223.0 656.5,241.1 675.7,241.7 660.5,253.4 665.9,271.8 650.0,261.0 634.1,271.8 639.5,253.4 624.3,241.7 643.5,241.1" fill="#0765bd"/>
<Circle cx="1350" cy="850" r="37" fill="#fff" stroke="#f5b301" strokeWidth="6"/>
<Polygon points="1350.0,823.0 1356.5,841.1 1375.7,841.7 1360.5,853.4 1365.9,871.8 1350.0,861.0 1334.1,871.8 1339.5,853.4 1324.3,841.7 1343.5,841.1" fill="#f5b301"/>
<Circle cx="1250" cy="650" r="37" fill="#fff" stroke="#f5b301" strokeWidth="6"/>
<Polygon points="1250.0,623.0 1256.5,641.1 1275.7,641.7 1260.5,653.4 1265.9,671.8 1250.0,661.0 1234.1,671.8 1239.5,653.4 1224.3,641.7 1243.5,641.1" fill="#f5b301"/>
<Circle cx="850" cy="1250" r="37" fill="#fff" stroke="#f5b301" strokeWidth="6"/>
<Polygon points="850.0,1223.0 856.5,1241.1 875.7,1241.7 860.5,1253.4 865.9,1271.8 850.0,1261.0 834.1,1271.8 839.5,1253.4 824.3,1241.7 843.5,1241.1" fill="#f5b301"/>
<Circle cx="650" cy="1350" r="37" fill="#fff" stroke="#078a36" strokeWidth="6"/>
<Polygon points="650.0,1323.0 656.5,1341.1 675.7,1341.7 660.5,1353.4 665.9,1371.8 650.0,1361.0 634.1,1371.8 639.5,1353.4 624.3,1341.7 643.5,1341.1" fill="#078a36"/>
{/* centre */}
<Polygon points="600,600 600,900 750,750" fill="#d32a2a"/>
<Polygon points="600,600 900,600 750,750" fill="#0765bd"/>
<Polygon points="900,600 900,900 750,750" fill="#f5b301"/>
<Polygon points="600,900 900,900 750,750" fill="#078a36"/>
<Rect x="600" y="600" width="300" height="300" fill="none" stroke="#5b3413" strokeWidth="4"/>
<G fill="#f7c62f" stroke="#a86f00" strokeWidth="4" strokeLinejoin="round">
<Path d="M705 690H795V720C795 755 776 776 750 776S705 755 705 720Z"/>
<Path d="M740 774H760V802H740Z"/><Path d="M718 802H782V822H718Z"/>
<Path fill="none" stroke="#f7c62f" strokeWidth="9" d="M705 700H687C687 732 697 744 716 746M795 700H813C813 732 803 744 784 746"/></G>
<G fill="none" stroke="#f7c62f" strokeWidth="10" strokeLinecap="round" strokeDasharray="4 16">
<Path d="M712 835C665 815 650 760 668 710"/><Path d="M788 835C835 815 850 760 832 710"/></G>
{/* 4 black corner arrows */}
<Path d="M945 850Q895 895 850 945" fill="none" stroke="#111111" strokeWidth="11" strokeLinecap="round"/>
<Polygon points="840,956 873,946 847,922" fill="#111111"/>
<Path d="M650 945Q605 895 555 850" fill="none" stroke="#111111" strokeWidth="11" strokeLinecap="round"/>
<Polygon points="544,840 554,873 578,847" fill="#111111"/>
<Path d="M555 650Q605 605 650 555" fill="none" stroke="#111111" strokeWidth="11" strokeLinecap="round"/>
<Polygon points="660,544 627,554 653,578" fill="#111111"/>
<Path d="M850 555Q895 605 945 650" fill="none" stroke="#111111" strokeWidth="11" strokeLinecap="round"/>
<Polygon points="956,660 946,627 922,653" fill="#111111"/>
{/* 4 coloured home-entry arrows */}
<Path d="M865 1450Q750 1460 750 1340" fill="none" stroke="#078a36" strokeWidth="14" strokeLinecap="round"/>
<Polygon points="750,1325 732,1355 768,1355" fill="#078a36"/>
<Path d="M50 865Q40 750 160 750" fill="none" stroke="#d32a2a" strokeWidth="14" strokeLinecap="round"/>
<Polygon points="175,750 145,732 145,768" fill="#d32a2a"/>
<Path d="M635 50Q750 40 750 160" fill="none" stroke="#0765bd" strokeWidth="14" strokeLinecap="round"/>
<Polygon points="750,175 768,145 732,145" fill="#0765bd"/>
<Path d="M1450 635Q1460 750 1340 750" fill="none" stroke="#d99a00" strokeWidth="14" strokeLinecap="round"/>
<Polygon points="1325,750 1355,768 1355,732" fill="#d99a00"/>
</Svg>
      {children}
    </View>
  );
}
