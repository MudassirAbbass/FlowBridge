param([ValidateSet('Detect','Slides','Browser','Media','Editor')][string]$Expected,[ValidateRange(-1,3)][int]$Index)
$ErrorActionPreference='Stop'
Add-Type -AssemblyName System.Windows.Forms
Add-Type -TypeDefinition @'
using System;
using System.Runtime.InteropServices;
public class ForegroundBridge {
 [DllImport("user32.dll")] public static extern IntPtr GetForegroundWindow();
 [DllImport("user32.dll")] public static extern uint GetWindowThreadProcessId(IntPtr hwnd,out uint proc);
}
'@
$win=[ForegroundBridge]::GetForegroundWindow()
[uint32]$targetId=0
[void][ForegroundBridge]::GetWindowThreadProcessId($win,[ref]$targetId)
$name=(Get-Process -Id $targetId).ProcessName
$profileName=switch ($name){
 'POWERPNT' {'Slides'}
 'chrome' {'Browser'}
 'msedge' {'Browser'}
 'firefox' {'Browser'}
 'Code' {'Editor'}
 'notepad' {'Editor'}
 'vlc' {'Media'}
 default {'Unsupported'}
}
$keys=@{
 Slides=@('{LEFT}','{RIGHT}','{HOME}','{END}')
 Editor=@('^f','{ESC}','{HOME}','{END}')
 Browser=@('%{LEFT}','%{RIGHT}','^{ADD}','^{SUBTRACT}')
 Media=@(' ','%{RIGHT}','%{LEFT}','f')
}
if($Index -ge 0 -and $Expected -eq $profileName -and $keys.ContainsKey($profileName)){
 if([ForegroundBridge]::GetForegroundWindow() -ne $win){ throw 'Focus changed. Retry.' }
 [System.Windows.Forms.SendKeys]::SendWait($keys[$profileName][$Index])
}
Write-Output $profileName
