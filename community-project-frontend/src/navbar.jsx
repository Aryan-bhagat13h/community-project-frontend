import { Fragment } from "react"
import logo from './assets/logo.png'

function NavBar(){
  return (
    <Fragment>
      <div>
        <img src={logo} height={40} width={40}/>
        <p>SolveSphere</p>
      </div>
      <div>
        <p>Home</p>
        <p>Explore problems</p>
        <p>projects</p>
        <p>About</p>
      </div>
    </Fragment>
  )
}
export {NavBar}